import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChefHat, Clock, ShoppingBag, Users } from 'lucide-react';
import type { RecipeDetail, RecipeSummary } from '../shared/types';
import { api, trackEvent } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function RecipesListPage() {
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [activeTag, setActiveTag] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Recipe Corner | Ekta Food Products';
    api<{ recipes: RecipeSummary[] }>('/api/recipes')
      .then((d) => setRecipes(d.recipes))
      .finally(() => setLoading(false));
  }, []);

  const allTags = Array.from(new Set(recipes.flatMap((r) => r.tags)));
  const filtered = activeTag ? recipes.filter((r) => r.tags.includes(activeTag)) : recipes;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-primary)]">Recipe Corner</p>
        <h1 className="font-display text-4xl sm:text-6xl font-bold mt-2">Cook Something Delicious</h1>
        <p className="text-[var(--ekta-muted)] mt-3">
          From creamy cafe white sauce to fiery Indian street-style bowls — tap any recipe to follow step by step and add the pasta straight to your cart.
        </p>
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          <button
            onClick={() => setActiveTag('')}
            className={`rounded-full px-4 py-2 text-xs font-semibold border cursor-pointer ${
              !activeTag ? 'bg-[#241A15] text-white border-[#241A15]' : 'border-[var(--ekta-border)]'
            }`}
          >
            All Recipes
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setActiveTag(tag)}
              className={`rounded-full px-4 py-2 text-xs font-semibold border cursor-pointer ${
                activeTag === tag ? 'bg-[#241A15] text-white border-[#241A15]' : 'border-[var(--ekta-border)]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-3xl bg-[#EADCC8]/60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((r) => (
            <Link key={r.id} to={`/recipes/${r.slug}`} className="group surface-card overflow-hidden flex flex-col hover:shadow-xl transition-all">
              <div className="aspect-[4/3] overflow-hidden bg-[#EADCC8] relative">
                <img src={r.image_url || '/images/recipe-white-sauce.jpg'} alt={r.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute top-3 left-3 rounded-full bg-[#FAF5EB]/95 px-3 py-1 text-[11px] font-semibold text-[#241A15]">
                  {r.cuisine_tag || r.difficulty}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h2 className="font-display text-2xl font-bold group-hover:text-[var(--ekta-primary)] transition-colors">{r.title}</h2>
                <p className="text-sm text-[var(--ekta-muted)] mt-2 line-clamp-2">{r.short_description}</p>
                <div className="mt-auto pt-4 flex items-center gap-4 text-xs font-medium text-[var(--ekta-muted)]">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {r.prep_time_minutes + r.cook_time_minutes} min</span>
                  <span className="inline-flex items-center gap-1"><ChefHat className="h-3.5 w-3.5" /> {r.difficulty}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Serves {r.servings}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecipeDetailPage() {
  const { slug } = useParams();
  const { bulkAddToCart } = useStore();
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api<{ recipe: RecipeDetail }>(`/api/recipes/${slug}`)
      .then((d) => {
        setRecipe(d.recipe);
        document.title = `${d.recipe.title} | Ekta Food Products`;
        trackEvent({ event_type: 'recipe_view', entity_type: 'recipe', entity_id: d.recipe.id, entity_name: d.recipe.title });
      })
      .catch(() => setRecipe(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12"><div className="h-96 rounded-3xl bg-[#EADCC8]/60 animate-pulse" /></div>;
  }
  if (!recipe) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Recipe not found</h1>
        <Link to="/recipes" className="btn-brand inline-block mt-6 px-6 py-3 text-sm font-semibold">All Recipes</Link>
      </div>
    );
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.short_description,
    image: recipe.image_url,
    prepTime: `PT${recipe.prep_time_minutes}M`,
    cookTime: `PT${recipe.cook_time_minutes}M`,
    recipeYield: `${recipe.servings} servings`,
    recipeIngredient: recipe.ingredients.map((i) => `${i.quantity_text ? i.quantity_text + ' ' : ''}${i.ingredient_text}`),
    recipeInstructions: recipe.steps.map((s) => ({ '@type': 'HowToStep', text: s.instruction })),
  };

  const handleShopIngredients = async () => {
    const items = recipe.products
      .map((p) => {
        const v = p.variants.find((vr) => vr.is_default === 1 && vr.available_qty > 0) || p.variants.find((vr) => vr.available_qty > 0);
        return v ? { variant_id: v.id, quantity: 1 } : null;
      })
      .filter((x): x is { variant_id: number; quantity: number } => Boolean(x));
    if (items.length > 0) await bulkAddToCart(items);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link to="/recipes" className="text-xs font-semibold text-[var(--ekta-primary)] hover:underline">← Back to Recipe Corner</Link>

      <div className="mt-4 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 aspect-[4/3] rounded-[2rem] overflow-hidden border border-[var(--ekta-border)] shadow-lg">
          <img src={recipe.image_url || '/images/recipe-white-sauce.jpg'} alt={recipe.title} className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-6 space-y-4">
          <span className="inline-block rounded-full bg-[#F3E9D8] px-3.5 py-1 text-xs font-semibold text-[var(--ekta-secondary)]">
            {recipe.cuisine_tag || 'Home Kitchen'}
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight">{recipe.title}</h1>
          <p className="text-[var(--ekta-muted)] leading-relaxed">{recipe.description || recipe.short_description}</p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="surface-card p-3 text-center">
              <div className="text-xs text-[var(--ekta-muted)]">Prep</div>
              <div className="font-bold text-sm mt-0.5">{recipe.prep_time_minutes} min</div>
            </div>
            <div className="surface-card p-3 text-center">
              <div className="text-xs text-[var(--ekta-muted)]">Cook</div>
              <div className="font-bold text-sm mt-0.5">{recipe.cook_time_minutes} min</div>
            </div>
            <div className="surface-card p-3 text-center">
              <div className="text-xs text-[var(--ekta-muted)]">Serves</div>
              <div className="font-bold text-sm mt-0.5">{recipe.servings}</div>
            </div>
          </div>
          {recipe.products.length > 0 && (
            <button onClick={handleShopIngredients} className="btn-brand px-6 py-3.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
              <ShoppingBag className="h-4 w-4" /> Add Required Pasta to Cart
            </button>
          )}
        </div>
      </div>

      <div className="mt-12 grid md:grid-cols-12 gap-8">
        <div className="md:col-span-4 surface-card p-6 h-fit">
          <h2 className="font-display text-2xl font-bold mb-4">Ingredients</h2>
          <ul className="space-y-3 text-sm">
            {recipe.ingredients.map((ing) => (
              <li key={ing.id} className="flex items-start justify-between gap-3 border-b border-[var(--ekta-border)] pb-2.5 last:border-0">
                <span>{ing.ingredient_text}</span>
                {ing.quantity_text && <span className="font-semibold text-[var(--ekta-primary)] shrink-0">{ing.quantity_text}</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-8 surface-card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold mb-5">Step-by-Step Instructions</h2>
          <ol className="space-y-5">
            {recipe.steps.map((s) => (
              <li key={s.id} className="flex gap-4">
                <span className="h-8 w-8 rounded-full bg-[#C8372D] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {s.step_number}
                </span>
                <p className="text-sm sm:text-base leading-relaxed pt-1">{s.instruction}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {recipe.products.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl font-bold mb-6">Ekta Products for This Recipe</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
            {recipe.products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
