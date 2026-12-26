import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { PageSection, Product, RecipeSummary } from '../shared/types';
import { api } from '../lib/api';
import { CmsSectionRenderer } from '../components/CmsSectionRenderer';
import { useStore } from '../context/StoreContext';

export function HomePage() {
  const { settings } = useStore();
  const [params] = useSearchParams();
  const preview = params.get('preview') === '1';
  const [sections, setSections] = useState<PageSection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = settings.seoDefaultTitle || 'Ekta Food Products — Every Shape. Every Taste. Every Moment.';
    Promise.all([
      api<{ sections: PageSection[] }>(`/api/pages/home${preview ? '?preview=1' : ''}`),
      api<{ products: Product[] }>('/api/products?limit=24'),
      api<{ recipes: RecipeSummary[] }>('/api/recipes?limit=12'),
    ])
      .then(([pg, pr, rc]) => {
        setSections(pg.sections);
        setProducts(pr.products);
        setRecipes(rc.recipes);
      })
      .finally(() => setLoading(false));
  }, [preview, settings.seoDefaultTitle]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-8">
        <div className="h-[480px] rounded-[2rem] bg-[#EADCC8]/60 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#EADCC8]/60 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {preview && (
        <div className="bg-[#D99B26] text-[#241A15] text-center py-2 text-xs font-bold tracking-wide">
          PREVIEW MODE — Viewing unpublished Website Builder draft changes
        </div>
      )}
      {sections.map((section) => (
        <CmsSectionRenderer key={section.section_key} section={section} products={products} recipes={recipes} />
      ))}
    </div>
  );
}
