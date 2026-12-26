import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Instagram,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HeroSlide, PageSection, Product, RecipeSummary } from '../shared/types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';
import { api, trackEvent } from '../lib/api';

function FloatingPastaAccent() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[1]" aria-hidden="true">
      <svg className="animate-float-slow absolute top-14 left-6 sm:left-14 w-12 h-12 text-[#D99B26]/35" viewBox="0 0 64 64" fill="none">
        <path d="M16 42c0-14 7-24 16-24s16 10 16 24" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
      </svg>
      <svg className="animate-float-reverse absolute bottom-20 right-8 sm:right-20 w-16 h-16 text-[#FAF5EB]/25" viewBox="0 0 64 64" fill="none">
        <path d="M14 24l36 16M18 16l28 32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <svg className="animate-float-slow absolute top-1/3 right-1/4 w-9 h-9 text-[#C8372D]/35 hidden md:block" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="18" stroke="currentColor" strokeWidth="8" strokeDasharray="16 10" />
      </svg>
    </div>
  );
}

function HeroSection({ section }: { section: PageSection }) {
  const cfg = section.config as { slides?: HeroSlide[]; autoplayMs?: number; showFloatingShapes?: boolean };
  const slides = (cfg.slides && cfg.slides.length > 0)
    ? cfg.slides
    : [
        {
          id: 'default',
          eyebrow: 'Every Shape. Every Taste. Every Moment.',
          headline: 'Life Is Better With Pasta.',
          subtext: 'Discover delicious pasta for every craving, every recipe and every family moment.',
          imageUrl: '/images/hero-pasta-feast.jpg',
          primaryCtaLabel: 'Shop Now',
          primaryCtaUrl: '/shop',
          secondaryCtaLabel: 'Explore Our Pasta',
          secondaryCtaUrl: '/shop#collection',
        },
      ];
  const [idx, setIdx] = useState(0);
  const current = slides[idx % slides.length];

  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), Number(cfg.autoplayMs || 6500));
    return () => clearInterval(t);
  }, [slides.length, cfg.autoplayMs]);

  return (
    <section className="relative overflow-hidden bg-[#1F1612] text-[#FAF5EB]">
      <div className="relative min-h-[540px] sm:min-h-[620px] lg:min-h-[680px] flex items-center">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.id || current.imageUrl}
            src={current.imageUrl}
            alt={current.headline}
            initial={{ opacity: 0.35, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.35 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-[#1B120E]/90 via-[#1B120E]/55 to-[#1B120E]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1B120E]/60 via-transparent to-transparent" />
        {cfg.showFloatingShapes !== false && <FloatingPastaAccent />}

        <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.headline}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45 }}
              className="max-w-2xl"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-[#FAF5EB]/15 backdrop-blur-md border border-[#FAF5EB]/25 px-4 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#F7DC9F]">
                <Sparkles className="h-3.5 w-3.5 text-[#D99B26]" />
                {current.eyebrow}
              </span>
              <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold leading-[1.03] tracking-tight mt-5">
                {current.headline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#F2E7D8]/90 max-w-xl leading-relaxed">
                {current.subtext}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to={current.primaryCtaUrl || '/shop'} className="btn-brand px-7 py-3.5 text-sm sm:text-base font-semibold inline-flex items-center gap-2 shadow-lg">
                  {current.primaryCtaLabel || 'Shop Now'} <ArrowRight className="h-4 w-4" />
                </Link>
                {current.secondaryCtaLabel && (
                  <Link
                    to={current.secondaryCtaUrl || '/shop'}
                    className="rounded-full border border-[#FAF5EB]/45 bg-[#FAF5EB]/10 hover:bg-[#FAF5EB] hover:text-[#241A15] backdrop-blur-sm px-7 py-3.5 text-sm sm:text-base font-semibold transition-all"
                  >
                    {current.secondaryCtaLabel}
                  </Link>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3">
            <button
              onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="h-9 w-9 rounded-full bg-black/35 hover:bg-black/60 backdrop-blur-sm flex items-center justify-center cursor-pointer"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-2">
              {slides.map((s, i) => (
                <button
                  key={s.id || i}
                  onClick={() => setIdx(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${i === idx ? 'w-8 bg-[#D99B26]' : 'w-2 bg-white/45'}`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => setIdx((i) => (i + 1) % slides.length)}
              className="h-9 w-9 rounded-full bg-black/35 hover:bg-black/60 backdrop-blur-sm flex items-center justify-center cursor-pointer"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ProductLinesSection({ section }: { section: PageSection }) {
  const { productLines, theme } = useStore();
  const cfg = section.config as { eyebrow?: string; subtitle?: string };
  if (productLines.length === 0) return null;

  return (
    <section
      id="product-lines"
      className="relative overflow-hidden border-b border-[var(--ekta-border)] bg-gradient-to-b from-[#FFFDF9] via-[var(--ekta-bg)] to-[var(--ekta-bg)] pasta-grain"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8372D]/10 text-[var(--ekta-primary)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em]">
              <Sparkles className="h-3.5 w-3.5" />
              {cfg.eyebrow || theme.brandName}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[56px] font-bold mt-3 leading-[1.06] tracking-tight">
              {section.title}
            </h1>
            {cfg.subtitle && (
              <p className="text-sm sm:text-base text-[var(--ekta-muted)] mt-2.5 leading-relaxed">
                {cfg.subtitle}
              </p>
            )}
          </div>
          <Link
            to="/shop"
            className="btn-outline-brand px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 self-start md:self-auto shrink-0"
          >
            Shop All Products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div
          className={`grid gap-5 sm:gap-6 ${
            productLines.length === 2
              ? 'md:grid-cols-2'
              : 'sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {productLines.map((line) => (
            <Link
              key={line.id}
              to={`/line/${line.slug}`}
              className="group relative rounded-[2rem] overflow-hidden border border-[var(--ekta-border)] min-h-[280px] sm:min-h-[360px] flex flex-col justify-end shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
            >
              <img
                src={line.card_image_url || line.hero_image_url || '/images/cat-combo.jpg'}
                alt={line.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A120E]/92 via-[#1A120E]/38 to-[#1A120E]/5" />
              <div className="relative z-10 p-6 sm:p-9 text-[#FAF5EB]">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm mb-3"
                  style={{ backgroundColor: line.accent_color }}
                >
                  {line.coming_soon === 1 ? 'Coming Soon' : `${line.product_count ?? 0} Products Live`}
                </span>
                <h2 className="font-display text-4xl sm:text-5xl font-bold leading-none">{line.name}</h2>
                {line.tagline && (
                  <p className="text-sm sm:text-base text-[#FAF5EB]/90 mt-2 max-w-md line-clamp-2">{line.tagline}</p>
                )}
                <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FAF5EB] text-[#241A15] px-5 py-2.5 text-sm font-bold shadow group-hover:gap-3 transition-all">
                  <span>{line.cta_label || `Enter ${line.name} Store`}</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoriesSection({ section }: { section: PageSection }) {
  const { categories, productLines } = useStore();
  const pastaVisible = productLines.some((l) => l.slug === 'pasta');
  const cfg = section.config as { eyebrow?: string; subtitle?: string; limit?: number };
  const list = categories.slice(0, Number(cfg.limit || 12));
  if (list.length === 0) return null;
  const heading = !pastaVisible && /pasta/i.test(section.title) ? 'Browse Categories' : section.title;
  const eyebrow = !pastaVisible && /shape/i.test(cfg.eyebrow || '') ? 'Categories' : (cfg.eyebrow || 'Categories');
  const subtitle = !pastaVisible && /pasta|shape|sauce/i.test(cfg.subtitle || '') ? 'Explore our currently available packs and seasonings.' : cfg.subtitle;

  return (
    <section id="collection" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">{eyebrow}</p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{heading}</h2>
          {subtitle && <p className="text-[var(--ekta-muted)] mt-2 max-w-2xl">{subtitle}</p>}
        </div>
        <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ekta-primary)] hover:underline shrink-0">
          {pastaVisible ? 'View All Shapes' : 'View All'} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
        {list.map((cat) => (
          <Link
            key={cat.id}
            to={`/category/${cat.slug}`}
            className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#EADCC8] border border-[var(--ekta-border)] shadow-sm"
          >
            <img
              src={cat.image_url || '/images/cat-penne.jpg'}
              alt={cat.name}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1D140F]/85 via-[#1D140F]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-[#FAF5EB]">
              <h3 className="font-display text-lg sm:text-xl font-bold leading-tight group-hover:translate-x-1 transition-transform">
                {cat.name}
              </h3>
              <p className="text-[11px] text-[#FAF5EB]/80 mt-0.5 line-clamp-1">
                {cat.product_count ? `${cat.product_count} pack${cat.product_count > 1 ? 's' : ''}` : 'Explore shape'}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function MoodFinderSection({ section }: { section: PageSection }) {
  const { moods } = useStore();
  const cfg = section.config as { eyebrow?: string; subtitle?: string };
  const [selectedSlug, setSelectedSlug] = useState<string>(moods[0]?.slug || '');
  useEffect(() => {
    if (!selectedSlug && moods[0]) setSelectedSlug(moods[0].slug);
  }, [moods, selectedSlug]);

  if (moods.length === 0) return null;
  const active = moods.find((m) => m.slug === selectedSlug) || moods[0];

  return (
    <section id="mood-finder" className="py-16 sm:py-22 bg-[#F3E9D8] pasta-grain border-y border-[var(--ekta-border)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-secondary)]">{cfg.eyebrow || 'Interactive Pairing'}</p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{section.title}</h2>
          {cfg.subtitle && <p className="text-[var(--ekta-muted)] mt-3">{cfg.subtitle}</p>}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {moods.map((mood) => {
            const isSelected = mood.slug === active.slug;
            return (
              <button
                key={mood.id}
                onClick={() => {
                  setSelectedSlug(mood.slug);
                  trackEvent({ event_type: 'mood_selected', entity_type: 'mood', entity_id: mood.id, entity_name: mood.name });
                }}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all border inline-flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#241A15] text-[#FAF5EB] border-[#241A15] shadow-md -translate-y-0.5'
                    : 'bg-[var(--ekta-surface)] text-[#241A15] border-[var(--ekta-border)] hover:border-[#241A15]'
                }`}
              >
                <span className="text-base">{mood.emoji}</span>
                <span>{mood.name}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active.slug}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="mt-10 rounded-3xl bg-[var(--ekta-surface)] border border-[var(--ekta-border)] p-6 sm:p-8 shadow-sm"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--ekta-border)]">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl flex items-center justify-center text-3xl shrink-0" style={{ backgroundColor: `${active.accent_color}1A` }}>
                  {active.emoji}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold">{active.name}</h3>
                  <p className="text-sm text-[var(--ekta-muted)]">{active.tagline}</p>
                </div>
              </div>
              <Link to="/shop" className="btn-outline-brand px-5 py-2 text-xs font-semibold shrink-0 self-start md:self-auto">
                Shop All Matches
              </Link>
            </div>

            <div className="mt-6 grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ekta-muted)] mb-3">Recommended Pasta</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {active.products.slice(0, 2).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5 flex flex-col gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ekta-muted)]">Paired Recipes</p>
                {active.recipes.slice(0, 2).map((r) => (
                  <Link
                    key={r.id}
                    to={`/recipes/${r.slug}`}
                    className="group flex gap-3.5 p-3 rounded-2xl bg-[#FAF5EB] border border-[var(--ekta-border)] hover:border-[var(--ekta-primary)] transition-colors"
                  >
                    <img src={r.image_url || '/images/recipe-white-sauce.jpg'} alt={r.title} className="w-24 h-24 rounded-xl object-cover shrink-0" />
                    <div className="flex flex-col justify-center min-w-0">
                      <span className="text-[11px] font-semibold text-[var(--ekta-secondary)]">{r.cuisine_tag || 'Recipe'}</span>
                      <h4 className="font-display text-lg font-bold leading-snug group-hover:text-[var(--ekta-primary)]">{r.title}</h4>
                      <span className="text-xs text-[var(--ekta-muted)] mt-1 inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {r.prep_time_minutes + r.cook_time_minutes} mins • {r.difficulty}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function NewsletterBlock({ section }: { section: PageSection }) {
  const { toast } = useStore();
  const cfg = section.config as { eyebrow?: string; subtitle?: string; placeholder?: string; buttonLabel?: string };
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
      <div className="relative overflow-hidden rounded-[2rem] bg-[#C8372D] text-[#FAF5EB] px-6 py-12 sm:p-16 text-center shadow-xl">
        <div className="relative z-10 max-w-xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FAD996]">{cfg.eyebrow || 'Newsletter'}</p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2">{section.title}</h2>
          <p className="mt-3 text-sm sm:text-base text-[#FAF5EB]/90">{cfg.subtitle}</p>
          <form
            className="mt-7 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!email.trim()) return;
              setBusy(true);
              try {
                const res = await api<{ message: string }>('/api/newsletter', {
                  method: 'POST',
                  body: JSON.stringify({ email: email.trim(), source: 'homepage' }),
                });
                toast(res.message, 'success');
                setEmail('');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Subscription failed', 'error');
              } finally {
                setBusy(false);
              }
            }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={cfg.placeholder || 'Enter your email address'}
              className="flex-1 rounded-full bg-white text-[#241A15] px-5 py-3 text-sm outline-none placeholder:text-[#8E7C70]"
            />
            <button disabled={busy} className="rounded-full bg-[#241A15] hover:bg-[#17100C] text-[#FAF5EB] px-7 py-3 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60">
              {busy ? 'Joining...' : cfg.buttonLabel || 'Subscribe'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function FaqBlock({ section }: { section: PageSection }) {
  const cfg = section.config as { eyebrow?: string; items?: Array<{ q: string; a: string }> };
  const items = cfg.items || [];
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">{cfg.eyebrow || 'FAQ'}</p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">{section.title}</h2>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="surface-card overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left font-semibold cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openIdx === i ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === i && <div className="px-6 pb-5 text-sm text-[var(--ekta-muted)] leading-relaxed">{item.a}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function CmsSectionRenderer({
  section,
  products,
  recipes,
}: {
  section: PageSection;
  products: Product[];
  recipes: RecipeSummary[];
}) {
  const { settings, productLines } = useStore();
  const pastaVisible = productLines.some((l) => l.slug === 'pasta');
  const cfg = section.config as Record<string, any>;

  switch (section.section_type) {
    case 'hero':
      return <HeroSection section={section} />;

    case 'product_lines':
      return <ProductLinesSection section={section} />;

    case 'categories':
      return <CategoriesSection section={section} />;

    case 'mood_finder':
      return pastaVisible ? <MoodFinderSection section={section} /> : null;

    case 'bestsellers':
    case 'new_arrivals':
    case 'product_collection': {
      const limit = Number(cfg.limit || 8);
      const list =
        section.section_type === 'bestsellers'
          ? products.filter((p) => p.is_bestseller === 1).slice(0, limit)
          : section.section_type === 'new_arrivals'
          ? products.filter((p) => p.is_new_arrival === 1).slice(0, limit)
          : products.slice(0, limit);
      const display = list.length > 0 ? list : products.slice(0, limit);
      if (display.length === 0) return null;
      const cleanSub = !pastaVisible && /pasta/i.test(cfg.subtitle || '') ? 'Popular favorites ready to ship today.' : cfg.subtitle;
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">{cfg.eyebrow || 'Curated'}</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{section.title}</h2>
              {cleanSub && <p className="text-[var(--ekta-muted)] mt-2 max-w-2xl">{cleanSub}</p>}
            </div>
            <Link to={cfg.ctaUrl || '/shop'} className="btn-outline-brand px-5 py-2.5 text-sm font-semibold shrink-0 inline-flex items-center gap-1.5">
              {cfg.ctaLabel || 'Shop All'} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {display.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      );
    }

    case 'story':
    case 'image_text': {
      if (!pastaVisible && /pasta/i.test(section.title || '')) return null;
      const steps = (cfg.steps as Array<{ number: string; title: string; description: string }>) || [];
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div className="relative aspect-[4/3] rounded-[2rem] overflow-hidden border border-[var(--ekta-border)] shadow-lg">
              <img src={cfg.imageUrl || '/images/story-wheat-to-plate.jpg'} alt={section.title} loading="lazy" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-secondary)]">{cfg.eyebrow || 'Our Story'}</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{section.title}</h2>
              {cfg.subtitle && <p className="mt-3 text-[var(--ekta-muted)] leading-relaxed">{cfg.subtitle}</p>}
              {cfg.content && <p className="mt-3 text-[var(--ekta-muted)] leading-relaxed whitespace-pre-line">{cfg.content}</p>}
              {steps.length > 0 && (
                <div className="mt-8 grid sm:grid-cols-2 gap-4">
                  {steps.map((st) => (
                    <div key={st.number} className="rounded-2xl bg-[var(--ekta-surface)] border border-[var(--ekta-border)] p-4">
                      <span className="font-mono-num text-xs font-bold text-[var(--ekta-primary)]">{st.number}</span>
                      <h3 className="font-display text-lg font-bold mt-1">{st.title}</h3>
                      <p className="text-xs text-[var(--ekta-muted)] mt-1 leading-relaxed">{st.description}</p>
                    </div>
                  ))}
                </div>
              )}
              {cfg.ctaLabel && (
                <Link to={cfg.ctaUrl || '/about'} className="btn-brand mt-7 px-6 py-3 text-sm font-semibold inline-flex items-center gap-2">
                  {cfg.ctaLabel} <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </section>
      );
    }

    case 'recipes': {
      const limit = Number(cfg.limit || 6);
      const list = recipes.slice(0, limit);
      if (!pastaVisible || list.length === 0) return null;
      return (
        <section className="py-16 bg-[#FFFDF9] border-y border-[var(--ekta-border)]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">{cfg.eyebrow || 'Recipe Corner'}</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 tracking-tight">{section.title}</h2>
                {cfg.subtitle && <p className="text-[var(--ekta-muted)] mt-2 max-w-2xl">{cfg.subtitle}</p>}
              </div>
              <Link to={cfg.ctaUrl || '/recipes'} className="btn-outline-brand px-5 py-2.5 text-sm font-semibold shrink-0 inline-flex items-center gap-1.5">
                {cfg.ctaLabel || 'All Recipes'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {list.map((r) => (
                <Link key={r.id} to={`/recipes/${r.slug}`} className="group surface-card overflow-hidden flex flex-col hover:shadow-lg transition-all">
                  <div className="aspect-[4/3] overflow-hidden bg-[#EADCC8] relative">
                    <img src={r.image_url || '/images/recipe-white-sauce.jpg'} alt={r.title} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute top-3 left-3 rounded-full bg-[#FAF5EB]/95 px-3 py-1 text-[11px] font-semibold text-[#241A15]">
                      {r.cuisine_tag || r.difficulty}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-display text-xl font-bold group-hover:text-[var(--ekta-primary)] transition-colors">{r.title}</h3>
                    <p className="text-sm text-[var(--ekta-muted)] mt-1.5 line-clamp-2">{r.short_description}</p>
                    <div className="mt-auto pt-4 flex items-center gap-4 text-xs text-[var(--ekta-muted)] font-medium">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {r.prep_time_minutes + r.cook_time_minutes} min</span>
                      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Serves {r.servings}</span>
                      <span className="ml-auto text-[var(--ekta-primary)] font-semibold">Cook →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case 'promo_banner':
    case 'countdown':
      if (!pastaVisible && /pasta/i.test(`${section.title || ''} ${cfg.description || ''}`)) return null;
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div
            className="rounded-[2rem] overflow-hidden grid md:grid-cols-2 items-center shadow-lg"
            style={{ backgroundColor: cfg.bgColor || '#241A15', color: cfg.textColor || '#FAF5EB' }}
          >
            <div className="p-8 sm:p-12 lg:p-16">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D99B26]">{cfg.eyebrow || 'Limited Offer'}</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2 leading-tight">{section.title}</h2>
              {cfg.description && <p className="mt-4 text-sm sm:text-base opacity-85 leading-relaxed">{cfg.description}</p>}
              <Link to={cfg.ctaUrl || '/offers'} className="btn-brand mt-7 px-7 py-3 text-sm font-semibold inline-flex items-center gap-2">
                {cfg.ctaLabel || 'Explore Offers'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="aspect-[4/3] md:aspect-auto md:h-full min-h-[260px]">
              <img src={cfg.imageUrl || '/images/cat-combo.jpg'} alt={section.title} loading="lazy" className="w-full h-full object-cover" />
            </div>
          </div>
        </section>
      );

    case 'why_choose':
    case 'quality': {
      const items = (cfg.items as Array<{ title: string; description: string; icon?: string }>) || [];
      const iconMap = { sparkles: Sparkles, flame: Flame, package: Package, shield: ShieldCheck };
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-secondary)]">{cfg.eyebrow || 'Why Ekta'}</p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold mt-2">{section.title}</h2>
            {cfg.subtitle && <p className="text-[var(--ekta-muted)] mt-2">{cfg.subtitle}</p>}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((it, i) => {
              const Icon = iconMap[(it.icon as keyof typeof iconMap) || 'sparkles'] || Sparkles;
              return (
                <div key={i} className="surface-card p-6 hover:border-[var(--ekta-primary)]/40 transition-colors">
                  <div className="h-11 w-11 rounded-2xl bg-[#F3E9D8] text-[var(--ekta-primary)] flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold">{it.title}</h3>
                  <p className="text-sm text-[var(--ekta-muted)] mt-2 leading-relaxed">{it.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case 'b2b_cta':
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="surface-card overflow-hidden grid lg:grid-cols-2 items-center">
            <div className="p-8 sm:p-12">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-secondary)]">{cfg.eyebrow || 'B2B Partnerships'}</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">{section.title}</h2>
              <p className="mt-3 text-[var(--ekta-muted)] leading-relaxed">{cfg.description}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={cfg.primaryCtaUrl || '/bulk-orders'} className="btn-brand px-6 py-3 text-sm font-semibold">
                  {cfg.primaryCtaLabel || 'Bulk Order Enquiry'}
                </Link>
                <Link to={cfg.secondaryCtaUrl || '/distributors'} className="btn-outline-brand px-6 py-3 text-sm font-semibold">
                  {cfg.secondaryCtaLabel || 'Become a Distributor'}
                </Link>
              </div>
            </div>
            <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px]">
              <img src={cfg.imageUrl || '/images/hero-family-pasta.jpg'} alt={section.title} loading="lazy" className="w-full h-full object-cover" />
            </div>
          </div>
        </section>
      );

    case 'faq':
      return <FaqBlock section={section} />;

    case 'social_gallery': {
      const images = (cfg.images as Array<{ url: string; caption?: string }>) || [];
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-8">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--ekta-primary)]">
              <Instagram className="h-3.5 w-3.5" /> {cfg.handle || '@ektafoodproducts'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">{section.title}</h2>
            {cfg.subtitle && <p className="text-[var(--ekta-muted)] mt-1">{cfg.subtitle}</p>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {images.map((img, i) => (
              <div key={i} className="group relative aspect-square rounded-2xl overflow-hidden bg-[#EADCC8]">
                <img src={img.url} alt={img.caption || 'Kitchen feed'} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                {img.caption && (
                  <div className="absolute inset-0 bg-[#241A15]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 text-xs text-white font-medium">
                    {img.caption}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'newsletter':
      return <NewsletterBlock section={section} />;

    case 'testimonials': {
      const items = (cfg.items as Array<{ name: string; city?: string; quote: string }>) || [];
      if (items.length === 0) return null;
      return (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-center mb-10">{section.title}</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {items.map((t, i) => (
              <div key={i} className="surface-card p-6">
                <p className="text-sm leading-relaxed italic">“{t.quote}”</p>
                <p className="mt-4 text-xs font-bold">{t.name}{t.city ? ` • ${t.city}` : ''}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case 'rich_text':
      return (
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
          {section.title && <h2 className="font-display text-3xl font-bold mb-4">{section.title}</h2>}
          <div className="surface-card p-7 text-sm sm:text-base leading-relaxed whitespace-pre-line text-[var(--ekta-muted)]">
            {String(cfg.content || '')}
          </div>
        </section>
      );

    case 'video':
      return (
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 text-center">
          <h2 className="font-display text-3xl font-bold mb-6">{section.title}</h2>
          {cfg.videoUrl ? (
            <div className="aspect-video rounded-3xl overflow-hidden border border-[var(--ekta-border)] shadow-lg bg-black">
              <iframe src={cfg.videoUrl} title={section.title} className="w-full h-full" allowFullScreen />
            </div>
          ) : (
            <div className="surface-card p-10 text-sm text-[var(--ekta-muted)]">Add a video embed URL in Admin → Website Builder.</div>
          )}
        </section>
      );

    case 'contact':
      return (
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="surface-card p-8 grid sm:grid-cols-3 gap-6">
            <div className="flex gap-3">
              <MapPin className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" />
              <div>
                <div className="font-semibold text-sm">Address</div>
                <div className="text-xs text-[var(--ekta-muted)] mt-1">{settings.address}, {settings.city}</div>
              </div>
            </div>
            <div className="flex gap-3">
              <Phone className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" />
              <div>
                <div className="font-semibold text-sm">Phone</div>
                <div className="text-xs text-[var(--ekta-muted)] mt-1">{settings.phone}</div>
              </div>
            </div>
            <div className="flex gap-3">
              <Mail className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" />
              <div>
                <div className="font-semibold text-sm">Email</div>
                <div className="text-xs text-[var(--ekta-muted)] mt-1">{settings.email}</div>
              </div>
            </div>
          </div>
        </section>
      );

    default:
      return null;
  }
}
