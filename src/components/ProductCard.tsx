import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../shared/types';
import { discountPercent, formatINR } from '../shared/money';
import { useStore } from '../context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { cart, addToCart, updateCartItem, removeCartItem, toggleWishlist, wishlistIds, setQuickViewProduct, settings } = useStore();
  const defaultVariant = product.variants.find((v) => v.is_default === 1) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number | undefined>(defaultVariant?.id);
  const [busy, setBusy] = useState(false);

  const variant = product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  if (!variant) return null;

  const off = discountPercent(variant.mrp_paise, variant.sale_price_paise);
  const inStock = variant.available_qty > 0;
  const isWishlisted = wishlistIds.has(product.id);
  const cartItem = cart?.items.find((it) => it.variant_id === variant.id);
  const qtyInCart = cartItem?.quantity ?? 0;
  const img1 = product.images[0]?.url || product.primary_image || '/images/cat-penne.jpg';
  const img2 = product.images[1]?.url;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock || busy) return;
    setBusy(true);
    try {
      await addToCart(variant.id, 1, `${product.name} (${variant.label})`, false);
    } finally {
      setBusy(false);
    }
  };

  const handleInc = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem || busy || cartItem.quantity >= variant.available_qty) return;
    setBusy(true);
    try {
      await updateCartItem(cartItem.id, { quantity: cartItem.quantity + 1 });
    } finally {
      setBusy(false);
    }
  };

  const handleDec = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartItem || busy) return;
    setBusy(true);
    try {
      if (cartItem.quantity <= 1) await removeCartItem(cartItem.id);
      else await updateCartItem(cartItem.id, { quantity: cartItem.quantity - 1 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="group surface-card overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_-24px_rgba(36,26,21,0.28)]">
      <div className="relative aspect-square overflow-hidden bg-[#F3E9D8]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={img1}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-all duration-500 ${
              img2 ? 'group-hover:opacity-0 group-hover:scale-105' : 'group-hover:scale-105'
            }`}
          />
          {img2 && (
            <img
              src={img2}
              alt={`${product.name} prepared`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-500 group-hover:opacity-100 group-hover:scale-100"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {product.is_bestseller === 1 && (
            <span className="rounded-full bg-[#C8372D] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              Bestseller
            </span>
          )}
          {product.is_new_arrival === 1 && (
            <span className="rounded-full bg-[#4A6B3C] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              New
            </span>
          )}
          {off > 0 && (
            <span className="rounded-full bg-[#D99B26] px-2.5 py-1 text-[11px] font-bold text-[#241A15] shadow-sm">
              {off}% OFF
            </span>
          )}
        </div>

        {/* Veg mark & quick actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className="h-9 w-9 rounded-full bg-[#FFFDF9]/90 backdrop-blur-sm border border-[#E8DCC8] flex items-center justify-center text-[#241A15] hover:bg-[#C8372D] hover:text-white hover:border-[#C8372D] transition-colors shadow-sm cursor-pointer"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#C8372D] text-[#C8372D] group-hover:text-white' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view"
            className="h-9 w-9 rounded-full bg-[#FFFDF9]/90 backdrop-blur-sm border border-[#E8DCC8] flex items-center justify-center text-[#241A15] hover:bg-[#241A15] hover:text-white transition-colors shadow-sm opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {!inStock && (
          <div className="absolute inset-x-0 bottom-0 bg-[#241A15]/80 text-[#FAF5EB] text-xs font-semibold tracking-wide text-center py-2">
            Out of Stock
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--ekta-muted)] mb-1">
          <span className="truncate font-medium">{product.category_name || product.product_line_name || 'Product'}</span>
          {product.review_count > 0 ? (
            <span className="flex items-center gap-1 shrink-0 font-semibold text-[#241A15]">
              <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
              {product.rating_avg.toFixed(1)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 shrink-0" title="Vegetarian">
              <span className="h-3.5 w-3.5 rounded-[3px] border border-[#2F6B35] flex items-center justify-center">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2F6B35]" />
              </span>
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug}`} className="font-display text-lg font-semibold leading-snug hover:text-[var(--ekta-primary)] transition-colors line-clamp-2">
          {product.name}
        </Link>

        {/* Variant selector pills */}
        {product.variants.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {product.variants.map((v) => {
              const vQty = cart?.items.find((it) => it.variant_id === v.id)?.quantity ?? 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    v.id === variant.id
                      ? 'bg-[#241A15] text-[#FAF5EB] border-[#241A15]'
                      : vQty > 0
                      ? 'bg-[#E8F3EA] text-[#1E5B2D] border-[#2F5D3A]/40'
                      : 'bg-transparent text-[var(--ekta-muted)] border-[var(--ekta-border)] hover:border-[#241A15]'
                  }`}
                >
                  {v.label}{vQty > 0 && v.id !== variant.id ? ` (${vQty})` : ''}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div className="flex flex-col leading-tight">
            <span className="font-mono-num text-base font-bold text-[var(--ekta-ink)]">
              {formatINR(variant.sale_price_paise, settings.currencySymbol)}
            </span>
            {variant.mrp_paise > variant.sale_price_paise && (
              <span className="font-mono-num text-xs text-[var(--ekta-muted)] line-through">
                {formatINR(variant.mrp_paise, settings.currencySymbol)}
              </span>
            )}
          </div>

          {qtyInCart > 0 && cartItem ? (
            <div className="inline-flex items-center rounded-full bg-[var(--ekta-primary)] text-white shadow-sm overflow-hidden shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={handleDec}
                aria-label={`Remove one ${product.name}`}
                className="h-8 w-7 sm:w-8 flex items-center justify-center hover:bg-black/15 active:bg-black/25 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[18px] sm:min-w-[22px] text-center text-xs font-bold font-mono-num">{qtyInCart}</span>
              <button
                type="button"
                disabled={busy || qtyInCart >= variant.available_qty}
                onClick={handleInc}
                aria-label={`Add one more ${product.name}`}
                className="h-8 w-7 sm:w-8 flex items-center justify-center hover:bg-black/15 active:bg-black/25 transition-colors disabled:opacity-45 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!inStock || busy}
              onClick={handleAdd}
              className="btn-brand inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> {inStock ? 'Add' : 'Sold Out'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
