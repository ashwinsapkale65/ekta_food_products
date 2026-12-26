import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, Users, Bell } from 'lucide-react';
import type { Category, Product, ProductLine, RecipeSummary } from '../shared/types';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { CmsSectionRenderer } from '../components/CmsSectionRenderer';

export function ProductLinePage() {
  const { slug } = useParams();
  const { toast, productLines } = useStore();
  const [line, setLine] = useState<ProductLine | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [activeCat, setActiveCat] = useState('');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setActiveCat('');
    api<{ line: ProductLine; categories: Category[]; products: Product[]; recipes: RecipeSummary[] }>(
      `/api/product-lines/${slug}`
    )
      .then((d) => {
        setLine(d.line);
        setCategories(d.categories);
        setProducts(d.products);
        setRecipes(d.recipes);
        document.title = d.line.seo_title || `${d.line.name} | Ekta Food Products`;
      })
      .catch(() => setLine(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-8">
        <div className="h-[380px] rounded-[2rem] bg-[#EADCC8]/60 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-64 rounded-2xl bg-[#EADCC8]/60 animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!line) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Product line not found</h1>
        <Link to="/shop" className="btn-brand inline-block mt-6 px-6 py-3 text-sm font-semibold">Browse All Products</Link>
      </div>
    );
  }

  const visibleProducts = activeCat ? products.filter((p) => p.category_slug === activeCat) : products;
  const heroImage = line.hero_image_url || line.card_image_url || '/images/hero-pasta-feast.jpg';
  const isPopcornBanner = heroImage === '/images/popcorn-banner-v2.webp';

  return (
    <div style={{ backgroundColor: line.bg_color || 'var(--ekta-bg)' }}>
      {/* Dedicated Product-Line Switcher Bar */}
      {productLines.length > 1 && (
        <div className="border-b border-[var(--ekta-border)] bg-[var(--ekta-surface)]/80 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ekta-muted)] mr-1 shrink-0">
              Ekta Lines:
            </span>
            {productLines.map((pl) => (
              <Link
                key={pl.id}
                to={`/line/${pl.slug}`}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap border transition-all inline-flex items-center gap-1.5 ${
                  pl.slug === line.slug
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-transparent border-[var(--ekta-border)] text-[var(--ekta-ink)] hover:border-[#241A15]'
                }`}
                style={pl.slug === line.slug ? { backgroundColor: pl.accent_color } : undefined}
              >
                <span>{pl.name}</span>
                {pl.coming_soon === 1 && (
                  <span className={`text-[9px] uppercase tracking-wide px-1.5 py-0.5 rounded-full ${pl.slug === line.slug ? 'bg-white/25' : 'bg-[#FDF3DD] text-[#8A5A10]'}`}>
                    Soon
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated Hero Banner */}
      <section className="relative overflow-hidden bg-[#1F1612] text-[#FAF5EB]">
        <div className="relative min-h-[380px] sm:min-h-[440px] flex items-center">
          <img
            src={heroImage}
            alt={line.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className={`absolute inset-0 bg-gradient-to-r ${isPopcornBanner
            ? 'from-[#240908]/90 via-[#310906]/70 to-[#310906]/50 lg:via-[#310906]/45 lg:to-transparent'
            : 'from-[#1A120E]/90 via-[#1A120E]/60 to-[#1A120E]/20'}`} />
          <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: line.accent_color }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {line.coming_soon === 1 ? `${line.name} — Coming Soon` : `Ekta ${line.name} Store`}
            </span>
            <h1 className={`font-display text-4xl sm:text-6xl font-bold mt-4 leading-tight ${isPopcornBanner ? 'max-w-2xl text-balance' : ''}`}>
              {line.tagline || `Discover Ekta ${line.name}`}
            </h1>
            {line.description && (
              <p className="mt-4 text-base text-[#F2E7D8]/90 max-w-2xl leading-relaxed">{line.description}</p>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              {visibleProducts.length > 0 ? (
                <a
                  href="#line-products"
                  className="rounded-full px-7 py-3 text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: line.accent_color }}
                >
                  Shop {line.name} <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link to="/bulk-orders" className="btn-brand px-7 py-3 text-sm font-semibold inline-flex items-center gap-2">
                  Bulk / Pre-Launch Enquiry <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link to="/" className="rounded-full border border-white/40 bg-white/10 hover:bg-white hover:text-[#241A15] px-6 py-3 text-sm font-semibold transition-colors">
                ← All Ekta Lines
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories inside this Product Line (shown only for multi-category lines) */}
      {line.slug !== 'popcorn' && categories.length > 1 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h2 className="font-display text-3xl sm:text-4xl font-bold">Browse {line.name} Categories</h2>
            {activeCat && (
              <button onClick={() => setActiveCat('')} className="text-xs font-semibold underline text-[var(--ekta-primary)] cursor-pointer">
                Show All {line.name}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {categories.map((cat) => {
              const selected = activeCat === cat.slug;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCat(selected ? '' : cat.slug)}
                  className={`group text-left rounded-2xl overflow-hidden border transition-all cursor-pointer bg-[var(--ekta-surface)] ${
                    selected ? 'ring-2 ring-offset-2 border-transparent shadow-md' : 'border-[var(--ekta-border)] hover:-translate-y-0.5'
                  }`}
                  style={selected ? ({ '--tw-ring-color': line.accent_color } as React.CSSProperties) : undefined}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#EADCC8]">
                    <img src={cat.image_url || line.card_image_url || '/images/cat-penne.jpg'} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="p-2.5">
                    <div className="font-display text-sm font-bold truncate">{cat.name}</div>
                    <div className="text-[11px] text-[var(--ekta-muted)]">{cat.product_count ?? 0} item(s)</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Products Grid OR Coming Soon Notify Card */}
      <section id="line-products" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        {visibleProducts.length === 0 ? (
          <div className="surface-card p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-4">
            <div className="h-14 w-14 rounded-2xl mx-auto flex items-center justify-center text-white shadow" style={{ backgroundColor: line.accent_color }}>
              <Bell className="h-7 w-7" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">
              {line.name} is Launching Soon!
            </h2>
            <p className="text-sm text-[var(--ekta-muted)] leading-relaxed">
              Be the first to know when our {line.name.toLowerCase()} range arrives on Ekta Food Products. Administrators can add {line.name} categories & products anytime inside <strong>Admin → Products</strong>.
            </p>
            <form
              className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto pt-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifyEmail.trim()) return;
                try {
                  await api('/api/newsletter', { method: 'POST', body: JSON.stringify({ email: notifyEmail.trim(), source: `line_${line.slug}` }) });
                  toast(`We'll notify you as soon as ${line.name} launches!`);
                  setNotifyEmail('');
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Unable to save email', 'error');
                }
              }}
            >
              <input
                type="email"
                required
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="Enter your email for launch alert"
                className="flex-1 rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-2.5 text-sm outline-none"
              />
              <button className="rounded-full text-white px-6 py-2.5 text-sm font-semibold cursor-pointer" style={{ backgroundColor: line.accent_color }}>
                Notify Me
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: line.accent_color }}>
                  {activeCat ? categories.find((c) => c.slug === activeCat)?.name : `All ${line.name}`}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold mt-1">Shop {line.name}</h2>
              </div>
              <span className="text-xs font-semibold text-[var(--ekta-muted)]">
                {visibleProducts.length} product{visibleProducts.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {visibleProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </>
        )}
      </section>

      {/* Interactive Mood Finder when viewing Pasta line */}
      {line.slug === 'pasta' && (
        <CmsSectionRenderer
          section={{
            section_key: 'line-pasta-mood',
            section_type: 'mood_finder',
            title: "What's Your Pasta Mood?",
            is_enabled: 1,
            display_order: 1,
            config: { eyebrow: 'Interactive Pairing', subtitle: 'Pick a craving to discover matching pasta shapes and recipes.' },
          }}
          products={products}
          recipes={recipes}
        />
      )}

      {/* Related Recipes */}
      {recipes.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-display text-3xl sm:text-4xl font-bold">{line.name} Recipe Corner</h2>
            <Link to="/recipes" className="text-sm font-semibold hover:underline" style={{ color: line.accent_color }}>All Recipes →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recipes.map((r) => (
              <Link key={r.id} to={`/recipes/${r.slug}`} className="group surface-card overflow-hidden flex flex-col hover:shadow-lg transition-all">
                <div className="aspect-[4/3] overflow-hidden bg-[#EADCC8]">
                  <img src={r.image_url || '/images/recipe-white-sauce.jpg'} alt={r.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-xl font-bold group-hover:text-[var(--ekta-primary)]">{r.title}</h3>
                  <div className="mt-2 flex gap-4 text-xs text-[var(--ekta-muted)]">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {r.prep_time_minutes + r.cook_time_minutes} min</span>
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Serves {r.servings}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
