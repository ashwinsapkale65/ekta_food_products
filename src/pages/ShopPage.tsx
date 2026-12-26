import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Product } from '../shared/types';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function ShopPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, productLines } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [availableWeights, setAvailableWeights] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeCategory = slug || searchParams.get('category') || '';
  const activeLine = searchParams.get('line') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'featured';
  const weight = searchParams.get('weight') || '';
  const inStock = searchParams.get('inStock') === '1';

  useEffect(() => {
    const cat = categories.find((c) => c.slug === activeCategory);
    document.title = cat ? `${cat.name} | Ekta Food Products` : 'Shop All Products | Ekta Food Products';
    setLoading(true);
    const qs = new URLSearchParams();
    if (activeCategory) qs.set('category', activeCategory);
    if (activeLine) qs.set('line', activeLine);
    if (search) qs.set('search', search);
    if (sort) qs.set('sort', sort);
    if (weight) qs.set('weight', weight);
    if (inStock) qs.set('inStock', '1');
    api<{ products: Product[]; availableWeights?: string[] }>(`/api/products?${qs.toString()}`)
      .then((d) => {
        setProducts(d.products);
        setAvailableWeights(d.availableWeights || []);
      })
      .finally(() => setLoading(false));
  }, [activeCategory, activeLine, search, sort, weight, inStock, categories]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    // Reset stale category & weight filters when switching product line so users never hit an empty mismatch
    if (key === 'line') {
      next.delete('category');
      next.delete('weight');
    }
    setSearchParams(next);
  };

  const visibleCategories = activeLine
    ? categories.filter((c) => c.product_line_slug === activeLine)
    : categories;
  const activeCatObj = categories.find((c) => c.slug === activeCategory);
  const activeLineObj = productLines.find((pl) => pl.slug === activeLine);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="rounded-3xl bg-[#F3E9D8] border border-[var(--ekta-border)] p-6 sm:p-10 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">Ekta Pantry</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold mt-1">
            {activeCatObj ? activeCatObj.name : activeLineObj ? activeLineObj.name : search ? `Results for “${search}”` : 'Shop All Products'}
          </h1>
          <p className="text-sm text-[var(--ekta-muted)] mt-2 max-w-xl">
            {activeCatObj?.description || activeLineObj?.description || 'Browse every Ekta Food Products line, flavor, combo box, and family pack.'}
          </p>
        </div>
        <div className="text-xs font-semibold text-[var(--ekta-muted)]">
          {loading ? 'Loading…' : `${products.length} product${products.length === 1 ? '' : 's'}`}
        </div>
      </div>

      {/* Filter & Sort toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ekta-muted)]" />
          <input
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
            placeholder="Search products, flavors, combos..."
            className="w-full rounded-full border border-[var(--ekta-border)] bg-[var(--ekta-surface)] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--ekta-primary)]"
          />
        </div>

        <button
          onClick={() => setFiltersOpen((v) => !v)}
          className="btn-outline-brand px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 lg:hidden cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4" /> Filters
        </button>

        <select
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="rounded-full border border-[var(--ekta-border)] bg-[var(--ekta-surface)] px-4 py-2.5 text-sm font-medium outline-none cursor-pointer"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="newest">Newest Arrivals</option>
          <option value="rating">Top Rated</option>
          <option value="name">Name (A–Z)</option>
        </select>

        {(activeCategory || search || weight || inStock) && (
          <button
            onClick={() => setSearchParams(new URLSearchParams())}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ekta-primary)] hover:underline cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Clear Filters
          </button>
        )}
      </div>

      {productLines.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => updateParam('line', '')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold border cursor-pointer ${!activeLine ? 'bg-[#241A15] text-white border-[#241A15]' : 'bg-[var(--ekta-surface)] border-[var(--ekta-border)]'}`}
          >
            All Lines
          </button>
          {productLines.map((pl) => (
            <button
              key={pl.id}
              onClick={() => updateParam('line', pl.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold border cursor-pointer ${activeLine === pl.slug ? 'text-white border-transparent' : 'bg-[var(--ekta-surface)] border-[var(--ekta-border)]'}`}
              style={activeLine === pl.slug ? { backgroundColor: pl.accent_color } : undefined}
            >
              {pl.name}{pl.coming_soon === 1 ? ' (Soon)' : ''}
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className={`lg:col-span-3 space-y-6 ${filtersOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="surface-card p-5 space-y-4">
            <h3 className="font-display text-lg font-bold">Categories</h3>
            <div className="flex flex-col gap-1">
              <button
                onClick={() => updateParam('category', '')}
                className={`text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                  !activeCategory ? 'bg-[#241A15] text-white font-semibold' : 'hover:bg-[#F3E9D8]'
                }`}
              >
                All Categories
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateParam('category', cat.slug)}
                  className={`text-left px-3 py-2 rounded-xl text-sm flex justify-between transition-colors cursor-pointer ${
                    activeCategory === cat.slug ? 'bg-[#241A15] text-white font-semibold' : 'hover:bg-[#F3E9D8]'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="opacity-65 text-xs">{cat.product_count ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {availableWeights.length > 0 && (
            <div className="surface-card p-5 space-y-3">
              <h3 className="font-display text-lg font-bold">Pack Weight</h3>
              <div className="flex flex-wrap gap-2">
                {['', ...availableWeights].map((w) => (
                  <button
                    key={w || 'all'}
                    onClick={() => updateParam('weight', w)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                      weight === w ? 'bg-[#241A15] text-white border-[#241A15]' : 'border-[var(--ekta-border)]'
                    }`}
                  >
                    {w || 'All'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="surface-card p-5">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateParam('inStock', e.target.checked ? '1' : '')}
                className="accent-[#C8372D] h-4 w-4"
              />
              In Stock Only
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 rounded-2xl bg-[#EADCC8]/60 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="surface-card p-12 text-center">
              <div className="text-4xl mb-3">🔍</div>
              <h3 className="font-display text-2xl font-bold">No products found</h3>
              <p className="text-sm text-[var(--ekta-muted)] mt-2">Try clearing your filters or searching for another product or pack size.</p>
              <button onClick={() => setSearchParams(new URLSearchParams())} className="btn-brand mt-5 px-6 py-2.5 text-sm font-semibold cursor-pointer">
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
