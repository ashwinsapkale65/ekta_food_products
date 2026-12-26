import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import type { Product } from '../shared/types';
import { api, trackEvent } from '../lib/api';
import { discountPercent, formatINR } from '../shared/money';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

interface ReviewRow {
  id: number;
  author_name: string;
  rating: number;
  title: string | null;
  comment: string;
  is_verified_purchase: number;
  created_at: string;
}

export function ProductDetailPage() {
  const { slug } = useParams();
  const { cart, setCartOpen, addToCart, toggleWishlist, wishlistIds, settings, toast } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'nutrition' | 'cooking' | 'reviews'>('details');
  const [reviewForm, setReviewForm] = useState({ author_name: '', rating: 5, title: '', comment: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api<{ product: Product; reviews: ReviewRow[] }>(`/api/products/${slug}`)
      .then((d) => {
        setProduct(d.product);
        setReviews(d.reviews);
        const def = d.product.variants.find((v) => v.is_default === 1) || d.product.variants[0];
        setSelectedVariantId(def?.id ?? null);
        setSelectedImg(0);
        setQty(1);
        document.title = d.product.seo_title || `${d.product.name} | Ekta Food Products`;
        trackEvent({ event_type: 'product_view', entity_type: 'product', entity_id: d.product.id, entity_name: d.product.name });
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 grid lg:grid-cols-2 gap-10">
        <div className="aspect-square rounded-3xl bg-[#EADCC8]/60 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 w-1/3 bg-[#EADCC8]/60 rounded animate-pulse" />
          <div className="h-12 w-3/4 bg-[#EADCC8]/60 rounded animate-pulse" />
          <div className="h-32 bg-[#EADCC8]/60 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-5xl mb-3">🍝</div>
        <h1 className="font-display text-3xl font-bold">Product not found</h1>
        <Link to="/shop" className="btn-brand inline-block mt-6 px-6 py-3 text-sm font-semibold">Back to Shop</Link>
      </div>
    );
  }

  const variant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const images = product.images.length > 0 ? product.images : [{ id: 0, product_id: product.id, url: '/images/cat-penne.jpg', alt_text: product.name, image_type: 'primary' as const, display_order: 1 }];
  const off = variant ? discountPercent(variant.mrp_paise, variant.sale_price_paise) : 0;
  const inStock = variant ? variant.available_qty > 0 : false;
  const wishlisted = wishlistIds.has(product.id);

  // Inject JSON-LD Product structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: variant?.sku || product.sku,
    description: product.short_description || product.description || product.name,
    image: images.map((i) => i.url),
    brand: { '@type': 'Brand', name: settings.businessName },
    offers: variant
      ? {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: (variant.sale_price_paise / 100).toFixed(2),
          availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-28 sm:pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Breadcrumbs */}
      <nav className="text-xs text-[var(--ekta-muted)] mb-6 flex items-center gap-2 flex-wrap">
        <Link to="/" className="hover:underline">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:underline">Shop</Link>
        {product.category_slug && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category_slug}`} className="hover:underline">{product.category_name}</Link>
          </>
        )}
        <span>/</span>
        <span className="text-[var(--ekta-ink)] font-medium">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Image Gallery with hover zoom */}
        <div className="lg:col-span-6 space-y-3">
          <div className="group relative aspect-square rounded-[2rem] overflow-hidden bg-[#F3E9D8] border border-[var(--ekta-border)]">
            <img
              src={images[selectedImg]?.url}
              alt={images[selectedImg]?.alt_text || product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            {product.is_demo === 1 && (
              <span className="absolute top-4 left-4 rounded-full bg-[#241A15]/80 text-[#FAF5EB] px-3 py-1 text-[11px] font-semibold">
                Demo Listing
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id || i}
                  onClick={() => setSelectedImg(i)}
                  className={`h-20 w-20 rounded-2xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                    i === selectedImg ? 'border-[var(--ekta-primary)]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.alt_text || product.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase Panel */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[var(--ekta-secondary)]">
              <span>{product.category_name || product.product_line_name || 'Product'}</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#2F6B35] px-2 py-0.5 text-[10px] text-[#2F6B35]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2F6B35]" /> VEG
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold mt-2 leading-tight">{product.name}</h1>
            {product.review_count > 0 && (
              <div className="mt-2 flex items-center gap-2 text-sm">
                <div className="flex items-center text-[#D99B26]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={`h-4 w-4 ${s <= Math.round(product.rating_avg) ? 'fill-[#D99B26]' : ''}`} />
                  ))}
                </div>
                <span className="font-semibold">{product.rating_avg.toFixed(1)}</span>
                <span className="text-[var(--ekta-muted)]">({product.review_count} review{product.review_count > 1 ? 's' : ''})</span>
              </div>
            )}
            <p className="mt-3 text-[var(--ekta-muted)] leading-relaxed">{product.short_description}</p>
          </div>

          {variant && (
            <div className="surface-card p-5 space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="font-mono-num text-3xl font-bold">{formatINR(variant.sale_price_paise, settings.currencySymbol)}</span>
                {variant.mrp_paise > variant.sale_price_paise && (
                  <>
                    <span className="font-mono-num text-base text-[var(--ekta-muted)] line-through">
                      {formatINR(variant.mrp_paise, settings.currencySymbol)}
                    </span>
                    <span className="rounded-full bg-[#D99B26] px-2.5 py-0.5 text-xs font-bold text-[#241A15]">
                      Save {off}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-[var(--ekta-muted)]">Inclusive of all applicable taxes • SKU: <span className="font-mono-num">{variant.sku}</span></p>

              {/* Variant Selector */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--ekta-muted)] mb-2">Choose Weight / Pack</div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => { setSelectedVariantId(v.id); setQty(1); }}
                      className={`rounded-2xl px-4 py-2.5 text-sm font-semibold border transition-all cursor-pointer ${
                        v.id === variant.id
                          ? 'bg-[#241A15] text-[#FAF5EB] border-[#241A15] shadow'
                          : 'bg-transparent border-[var(--ekta-border)] hover:border-[#241A15]'
                      }`}
                    >
                      <span>{v.label}</span>
                      <span className="ml-2 text-xs opacity-75 font-mono-num">{formatINR(v.sale_price_paise, settings.currencySymbol)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Stock Status */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                {inStock ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[var(--ekta-secondary)]" />
                    <span className="text-[var(--ekta-secondary)]">
                      In stock{variant.available_qty <= variant.low_stock_threshold ? ` — only ${variant.available_qty} left!` : ''}
                    </span>
                  </>
                ) : (
                  <span className="text-[#C8372D]">Currently out of stock</span>
                )}
              </div>

              {/* Qty + Actions */}
              <div className="flex flex-wrap gap-3 pt-1">
                <div className="flex items-center rounded-full border border-[var(--ekta-border)] bg-white">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3 cursor-pointer" aria-label="Decrease"><Minus className="h-4 w-4" /></button>
                  <span className="w-9 text-center font-bold text-sm">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(Math.max(1, variant.available_qty), q + 1))} className="p-3 cursor-pointer" aria-label="Increase"><Plus className="h-4 w-4" /></button>
                </div>
                <button
                  disabled={!inStock}
                  onClick={() => addToCart(variant.id, qty, `${product.name} (${variant.label})`, false)}
                  className="btn-brand flex-1 min-w-[180px] py-3 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" /> {inStock ? 'Add to Cart' : 'Out of Stock'}
                </button>
                <button
                  onClick={() => toggleWishlist(product.id)}
                  className="h-12 w-12 rounded-full border border-[var(--ekta-border)] bg-white flex items-center justify-center hover:border-[#C8372D] cursor-pointer"
                  aria-label="Wishlist"
                >
                  <Heart className={`h-5 w-5 ${wishlisted ? 'fill-[#C8372D] text-[#C8372D]' : ''}`} />
                </button>
              </div>
            </div>
          )}

          {/* PIN code delivery checker */}
          <div className="surface-card p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ekta-muted)] mb-2">
              <Truck className="h-4 w-4 text-[var(--ekta-primary)]" /> Check Delivery Availability
            </div>
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await api<{ serviceable: boolean; message: string; codAvailable?: boolean }>(`/api/serviceability/${pincode.trim()}`);
                  setPinMsg({ ok: res.serviceable, text: `${res.message}${res.codAvailable ? ' COD available.' : ''}` });
                } catch (err) {
                  setPinMsg({ ok: false, text: err instanceof Error ? err.message : 'Enter a valid 6-digit PIN.' });
                }
              }}
            >
              <input
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit PIN code"
                className="flex-1 rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2 text-sm outline-none"
              />
              <button type="submit" className="rounded-full bg-[#241A15] text-white px-5 py-2 text-xs font-semibold cursor-pointer">Check</button>
            </form>
            {pinMsg && (
              <p className={`mt-2 text-xs font-medium ${pinMsg.ok ? 'text-[var(--ekta-secondary)]' : 'text-[#C8372D]'}`}>
                {pinMsg.text}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="surface-card p-3.5 flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-[var(--ekta-primary)] shrink-0" />
              <div><div className="font-semibold">Cook Time</div><div className="text-[var(--ekta-muted)]">{product.cooking_time_minutes ? `${product.cooking_time_minutes} mins` : 'See pack'}</div></div>
            </div>
            <div className="surface-card p-3.5 flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--ekta-secondary)] shrink-0" />
              <div><div className="font-semibold">Shelf Life</div><div className="text-[var(--ekta-muted)]">{product.shelf_life || 'See pack label'}</div></div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-14">
        <div className="flex gap-2 overflow-x-auto border-b border-[var(--ekta-border)] pb-3">
          {([
            ['details', 'Description & Ingredients'],
            ['nutrition', 'Nutrition Info'],
            ['cooking', 'Cooking & Storage'],
            ['reviews', `Reviews (${reviews.length})`],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`rounded-full px-5 py-2 text-sm font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === key ? 'bg-[#241A15] text-white' : 'hover:bg-[#F3E9D8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="surface-card p-6 sm:p-8 mt-4">
          {activeTab === 'details' && (
            <div className="space-y-4 text-sm leading-relaxed">
              <p className="text-[var(--ekta-ink)]">{product.description}</p>
              <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--ekta-border)]">
                <div><h4 className="font-bold mb-1">Ingredients</h4><p className="text-[var(--ekta-muted)]">{product.ingredients || 'Update in Admin → Products'}</p></div>
                <div><h4 className="font-bold mb-1">Allergen Information</h4><p className="text-[var(--ekta-muted)]">{product.allergen_info || 'Update in Admin → Products'}</p></div>
                <div className="sm:col-span-2"><h4 className="font-bold mb-1">Labelling Notes</h4><p className="text-[var(--ekta-muted)]">{product.food_labelling_info || 'Refer to product packaging'}</p></div>
              </div>
            </div>
          )}

          {activeTab === 'nutrition' && (
            <div className="max-w-lg">
              {product.nutrition ? (
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(product.nutrition).map(([k, v]) => (
                      <tr key={k} className="border-b border-[var(--ekta-border)]">
                        <td className="py-2.5 font-medium">{k}</td>
                        <td className="py-2.5 text-right text-[var(--ekta-muted)]">{String(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-sm text-[var(--ekta-muted)]">Nutritional values can be added by the administrator in Admin → Products.</p>
              )}
            </div>
          )}

          {activeTab === 'cooking' && (
            <div className="grid sm:grid-cols-2 gap-6 text-sm leading-relaxed">
              <div><h4 className="font-bold mb-1">Cooking Instructions</h4><p className="text-[var(--ekta-muted)]">{product.cooking_instructions || 'Boil in salted water until tender.'}</p></div>
              <div><h4 className="font-bold mb-1">Storage Instructions</h4><p className="text-[var(--ekta-muted)]">{product.storage_instructions || 'Store in a cool, dry place.'}</p></div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-[var(--ekta-muted)]">No approved reviews yet. Be the first to share your thoughts!</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="border-b border-[var(--ekta-border)] pb-4">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{rev.author_name} {rev.is_verified_purchase === 1 && <span className="text-[11px] text-[var(--ekta-secondary)] font-normal">• Verified Buyer</span>}</span>
                        <span className="text-[#D99B26] text-xs">{'★'.repeat(rev.rating)}</span>
                      </div>
                      {rev.title && <div className="font-semibold text-sm mt-1">{rev.title}</div>}
                      <p className="text-sm text-[var(--ekta-muted)] mt-1">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
              <form
                className="lg:col-span-5 space-y-3 bg-[#FAF5EB] rounded-2xl p-5 border border-[var(--ekta-border)]"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const res = await api<{ message: string }>(`/api/products/${product.slug}/reviews`, {
                      method: 'POST',
                      body: JSON.stringify(reviewForm),
                    });
                    toast(res.message, 'success');
                    setReviewForm({ author_name: '', rating: 5, title: '', comment: '' });
                  } catch (err) {
                    toast(err instanceof Error ? err.message : 'Unable to submit review', 'error');
                  }
                }}
              >
                <h4 className="font-display text-lg font-bold">Write a Review</h4>
                <input required placeholder="Your name" value={reviewForm.author_name} onChange={(e) => setReviewForm((f) => ({ ...f, author_name: e.target.value }))} className="w-full rounded-xl border border-[var(--ekta-border)] bg-white px-3.5 py-2 text-sm outline-none" />
                <select value={reviewForm.rating} onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))} className="w-full rounded-xl border border-[var(--ekta-border)] bg-white px-3.5 py-2 text-sm outline-none">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
                </select>
                <input placeholder="Headline (optional)" value={reviewForm.title} onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))} className="w-full rounded-xl border border-[var(--ekta-border)] bg-white px-3.5 py-2 text-sm outline-none" />
                <textarea required rows={3} placeholder="Share how you cooked it!" value={reviewForm.comment} onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))} className="w-full rounded-xl border border-[var(--ekta-border)] bg-white px-3.5 py-2 text-sm outline-none" />
                <button type="submit" className="btn-brand w-full py-2.5 text-sm font-semibold cursor-pointer">Submit Review</button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Related Recipes */}
      {product.related_recipes && product.related_recipes.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl font-bold mb-6">Cook With This Pasta</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {product.related_recipes.map((r) => (
              <Link key={r.id} to={`/recipes/${r.slug}`} className="group surface-card overflow-hidden flex gap-4 p-3 items-center hover:border-[var(--ekta-primary)]">
                <img src={r.image_url || '/images/recipe-white-sauce.jpg'} alt={r.title} className="w-24 h-24 rounded-xl object-cover shrink-0" />
                <div>
                  <h3 className="font-display text-lg font-bold group-hover:text-[var(--ekta-primary)]">{r.title}</h3>
                  <p className="text-xs text-[var(--ekta-muted)] mt-1">{r.prep_time_minutes + r.cook_time_minutes} min • {r.difficulty}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {product.related_products && product.related_products.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl font-bold mb-6">You May Also Love</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {product.related_products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Add to Cart */}
      {variant && (
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-[var(--ekta-surface)]/95 backdrop-blur-md border-t border-[var(--ekta-border)] px-4 py-3 flex items-center justify-between gap-2.5">
          <div className="shrink-0">
            <div className="font-mono-num text-base font-bold leading-none">{formatINR(variant.sale_price_paise, settings.currencySymbol)}</div>
            <div className="text-[11px] text-[var(--ekta-muted)]">{variant.label}</div>
          </div>
          {cart && cart.item_count > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="rounded-full bg-[#241A15] text-white px-3.5 py-3 text-xs font-semibold shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Cart ({cart.item_count})
            </button>
          )}
          <button
            disabled={!inStock}
            onClick={() => addToCart(variant.id, qty, `${product.name} (${variant.label})`, false)}
            className="btn-brand flex-1 py-3 text-sm font-semibold disabled:opacity-45 cursor-pointer"
          >
            {inStock ? 'Add to Cart' : 'Out of Stock'}
          </button>
        </div>
      )}
    </div>
  );
}
