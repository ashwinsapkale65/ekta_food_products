import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  GripVertical,
  History,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { NavItem, PageSection, ThemeConfig } from '../shared/types';

const SECTION_TEMPLATES: Array<{ type: PageSection['section_type']; label: string; title: string; config: Record<string, unknown> }> = [
  { type: 'hero', label: 'Hero Banner', title: 'Hero Banner', config: { slides: [{ id: 's1', eyebrow: 'Ekta Food Products', headline: 'Delicious Food, Every Moment.', subtext: 'Discover pasta, snacks, and family favorites.', imageUrl: '/images/hero-pasta-feast.jpg', primaryCtaLabel: 'Shop Now', primaryCtaUrl: '/shop' }], showFloatingShapes: true } },
  { type: 'product_lines', label: 'Product Lines Hub', title: 'Explore Our Food Lines', config: { eyebrow: 'Ekta Food Products', subtitle: 'Pick a product line to explore its dedicated storefront.' } },
  { type: 'promo_banner', label: 'Promotional Banner', title: 'Special Weekend Offer', config: { eyebrow: 'Limited Time', description: 'Save on family packs and curated pasta combos.', imageUrl: '/images/cat-combo.jpg', ctaLabel: 'View Offers', ctaUrl: '/offers', bgColor: '#241A15', textColor: '#FAF5EB' } },
  { type: 'categories', label: 'Category Grid', title: 'Explore the Pasta Collection', config: { eyebrow: 'Our Shapes', subtitle: 'Pick your favorite pasta silhouette.', limit: 12 } },
  { type: 'bestsellers', label: 'Bestsellers Grid', title: 'Bestselling Products', config: { eyebrow: 'Most Loved', subtitle: 'Popular pantry favorites.', limit: 8, ctaLabel: 'Shop All', ctaUrl: '/shop' } },
  { type: 'mood_finder', label: 'Pasta Mood Finder', title: "What's Your Pasta Mood?", config: { eyebrow: 'Interactive Pairing', subtitle: 'Pick a craving to discover matching pasta and recipes.' } },
  { type: 'recipes', label: 'Recipe Collection', title: 'Recipe Corner', config: { eyebrow: 'Cook With Us', subtitle: 'Quick weeknight pasta inspiration.', limit: 6 } },
  { type: 'image_text', label: 'Image & Text', title: 'Our Craft Story', config: { eyebrow: 'About Us', content: 'Share your brand story here.', imageUrl: '/images/story-wheat-to-plate.jpg', ctaLabel: 'Learn More', ctaUrl: '/about' } },
  { type: 'rich_text', label: 'Rich Text Block', title: 'Custom Heading', config: { content: 'Write your custom page content here.' } },
  { type: 'faq', label: 'FAQ Section', title: 'Frequently Asked Questions', config: { eyebrow: 'Good to Know', items: [{ q: 'Question here?', a: 'Answer here.' }] } },
  { type: 'testimonials', label: 'Testimonials', title: 'Customer Stories', config: { items: [] } },
  { type: 'newsletter', label: 'Newsletter Signup', title: 'Join the Pasta Table', config: { eyebrow: 'Stay Updated', subtitle: 'Get fresh recipes and offers.', placeholder: 'Your email', buttonLabel: 'Subscribe' } },
  { type: 'video', label: 'Video Embed', title: 'Watch Our Kitchen Story', config: { videoUrl: '' } },
  { type: 'contact', label: 'Contact Info Card', title: 'Reach Us', config: {} },
];

export function AdminWebsiteBuilder() {
  const { toast, refreshBootstrap } = useStore();
  const [pages, setPages] = useState<any[]>([]);
  const [activeSlug, setActiveSlug] = useState('home');
  const [sections, setSections] = useState<PageSection[]>([]);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const loadPages = () => api<{ pages: any[] }>('/api/admin/cms/pages').then((d) => setPages(d.pages));
  const loadBuilder = (slug: string) =>
    api<{ page: any; draftSections: PageSection[]; revisions: any[] }>(`/api/admin/cms/pages/${slug}/builder`).then((d) => {
      setSections(d.draftSections);
      setRevisions(d.revisions);
      setSelectedIdx(0);
    });

  useEffect(() => { loadPages(); }, []);
  useEffect(() => { loadBuilder(activeSlug); }, [activeSlug]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setSections(next);
    setSelectedIdx(to);
  };

  const addSection = (tpl: (typeof SECTION_TEMPLATES)[number]) => {
    const item: PageSection = {
      section_key: `${tpl.type}-${Date.now().toString(36)}`,
      section_type: tpl.type,
      title: tpl.title,
      is_enabled: 1,
      display_order: sections.length + 1,
      config: JSON.parse(JSON.stringify(tpl.config)),
    };
    setSections([...sections, item]);
    setSelectedIdx(sections.length);
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      await api(`/api/admin/cms/pages/${activeSlug}/draft`, {
        method: 'PUT',
        body: JSON.stringify({
          sections: sections.map((s, i) => ({ ...s, display_order: i + 1 })),
        }),
      });
      toast('Draft saved! Preview it or click Publish Live.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const publishLive = async () => {
    await saveDraft();
    try {
      await api(`/api/admin/cms/pages/${activeSlug}/publish`, { method: 'POST', body: JSON.stringify({}) });
      toast('Published live to your storefront!');
      await refreshBootstrap(false);
      loadBuilder(activeSlug);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Publish failed', 'error');
    }
  };

  const current = sections[selectedIdx];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={activeSlug} onChange={(e) => setActiveSlug(e.target.value)} className="rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3.5 py-2 text-sm font-semibold">
            {pages.map((p) => <option key={p.slug} value={p.slug}>{p.title} ({p.page_type === 'home' ? '/' : `/p/${p.slug}`})</option>)}
          </select>
          <form className="flex gap-1.5" onSubmit={async (e) => {
            e.preventDefault();
            if (!newPageTitle.trim()) return;
            const res = await api<{ slug: string }>('/api/admin/cms/pages', { method: 'POST', body: JSON.stringify({ title: newPageTitle.trim(), status: 'draft' }) });
            setNewPageTitle('');
            await loadPages();
            setActiveSlug(res.slug);
            toast('New custom page created!');
          }}>
            <input value={newPageTitle} onChange={(e) => setNewPageTitle(e.target.value)} placeholder="New page title..." className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-xs w-40" />
            <button type="submit" className="rounded-xl bg-[#FAF5EB] border border-[#E6DAC6] px-3 py-2 text-xs font-semibold cursor-pointer">+ Page</button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={activeSlug === 'home' ? '/?preview=1' : `/p/${activeSlug}?preview=1`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DAC6] px-3.5 py-2 text-xs font-semibold hover:bg-[#FAF5EB]">
            <Eye className="h-3.5 w-3.5" /> Preview Draft <ExternalLink className="h-3 w-3" />
          </a>
          <button disabled={saving} onClick={saveDraft} className="inline-flex items-center gap-1.5 rounded-xl bg-[#241A15] text-white px-4 py-2 text-xs font-semibold cursor-pointer">
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button onClick={publishLive} className="inline-flex items-center gap-1.5 rounded-full bg-[#C8372D] text-white px-5 py-2 text-xs font-semibold cursor-pointer">
            Publish Live
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Section List with Reorder & Drag Handle */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white rounded-2xl border border-[#E6DAC6] p-4 space-y-2">
            <h3 className="font-display font-bold text-base mb-2">Page Sections ({sections.length})</h3>
            {sections.map((s, idx) => (
              <div
                key={s.section_key}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(idx))}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const from = Number(e.dataTransfer.getData('text/plain'));
                  if (Number.isFinite(from) && from !== idx) move(from, idx);
                }}
                onClick={() => setSelectedIdx(idx)}
                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                  idx === selectedIdx ? 'border-[#C8372D] bg-[#FDF5F3]' : 'border-[#E6DAC6] bg-[#FAF5EB]/50 hover:bg-[#FAF5EB]'
                }`}
              >
                <GripVertical className="h-4 w-4 text-[#8E7C70] shrink-0 cursor-grab" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{s.title || s.section_type}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[#665448]">{s.section_type} {!s.is_enabled && '• HIDDEN'}</div>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); move(idx, idx - 1); }} className="p-1 hover:bg-white rounded" title="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={(e) => { e.stopPropagation(); move(idx, idx + 1); }} className="p-1 hover:bg-white rounded" title="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={(e) => {
                  e.stopPropagation();
                  const copy = { ...s, section_key: `${s.section_type}-${Date.now().toString(36)}`, title: `${s.title} (Copy)`, config: JSON.parse(JSON.stringify(s.config)) };
                  const next = [...sections]; next.splice(idx + 1, 0, copy); setSections(next);
                }} className="p-1 hover:bg-white rounded" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={(e) => {
                  e.stopPropagation();
                  const next = sections.filter((_, i) => i !== idx);
                  setSections(next); setSelectedIdx(Math.max(0, idx - 1));
                }} className="p-1 text-[#C8372D] hover:bg-white rounded" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E6DAC6] p-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#665448] mb-2">Add Section Block</h4>
            <div className="flex flex-wrap gap-1.5">
              {SECTION_TEMPLATES.map((tpl) => (
                <button key={tpl.type} onClick={() => addSection(tpl)} className="inline-flex items-center gap-1 rounded-full bg-[#FAF5EB] hover:bg-[#EDE1CC] border border-[#E6DAC6] px-3 py-1.5 text-xs font-medium cursor-pointer">
                  <Plus className="h-3 w-3" /> {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {revisions.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E6DAC6] p-4 space-y-2">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#665448] flex items-center gap-1.5"><History className="h-3.5 w-3.5" /> Published Revisions</h4>
              {revisions.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs py-1 border-b border-[#F0E6D7] last:border-0">
                  <span>{r.label}</span>
                  <button onClick={async () => {
                    await api(`/api/admin/cms/pages/${activeSlug}/revisions/${r.id}/restore`, { method: 'POST' });
                    toast('Restored revision to draft!');
                    loadBuilder(activeSlug);
                  }} className="inline-flex items-center gap-1 text-[#C8372D] font-semibold cursor-pointer"><RotateCcw className="h-3 w-3" /> Restore</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section Inspector */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E6DAC6] p-6 space-y-4 h-fit sticky top-20">
          {!current ? (
            <p className="text-sm text-[#665448]">Select a section on the left to edit its content, imagery, layout, and colors.</p>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-[#E6DAC6] pb-3">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#C8372D]">{current.section_type}</span>
                  <h3 className="font-display text-2xl font-bold">{current.title || 'Edit Section'}</h3>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={Boolean(current.is_enabled)} onChange={(e) => {
                    const next = [...sections]; next[selectedIdx] = { ...current, is_enabled: e.target.checked ? 1 : 0 }; setSections(next);
                  }} className="accent-[#C8372D] h-4 w-4" />
                  Enabled
                </label>
              </div>

              <label className="block text-xs font-semibold">Section Heading
                <input value={current.title} onChange={(e) => {
                  const next = [...sections]; next[selectedIdx] = { ...current, title: e.target.value }; setSections(next);
                }} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3.5 py-2.5 text-sm font-normal" />
              </label>

              {(['eyebrow', 'subtitle', 'description', 'content', 'imageUrl', 'videoUrl', 'ctaLabel', 'ctaUrl', 'bgColor', 'textColor'] as const).map((field) => {
                if (!(field in current.config) && !['eyebrow', 'subtitle', 'imageUrl'].includes(field)) return null;
                const val = String((current.config as Record<string, unknown>)[field] ?? '');
                const isLong = field === 'content' || field === 'description' || field === 'subtitle';
                return (
                  <label key={field} className="block text-xs font-semibold capitalize">
                    {field.replace(/([A-Z])/g, ' $1')}
                    {isLong ? (
                      <textarea rows={3} value={val} onChange={(e) => {
                        const next = [...sections]; next[selectedIdx] = { ...current, config: { ...current.config, [field]: e.target.value } }; setSections(next);
                      }} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3.5 py-2 text-sm font-normal" />
                    ) : (
                      <input value={val} onChange={(e) => {
                        const next = [...sections]; next[selectedIdx] = { ...current, config: { ...current.config, [field]: e.target.value } }; setSections(next);
                      }} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3.5 py-2 text-sm font-normal" />
                    )}
                  </label>
                );
              })}

              <label className="block text-xs font-semibold">Advanced Section Configuration (JSON)
                <textarea
                  rows={8}
                  value={JSON.stringify(current.config, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value);
                      const next = [...sections]; next[selectedIdx] = { ...current, config: parsed }; setSections(next);
                    } catch {
                      // allow intermediate typing
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#1F1612] text-[#F5ECDF] font-mono-num p-3 text-xs font-normal"
                />
              </label>
              <p className="text-[11px] text-[#665448]">Changes are saved safely to draft first. Preview before clicking <strong>Publish Live</strong>.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminThemeCustomizer() {
  const { toast, refreshBootstrap } = useStore();
  const [theme, setTheme] = useState<ThemeConfig | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'faviconUrl' | null>(null);
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    api<{ draft: ThemeConfig }>('/api/admin/cms/theme').then((d) => setTheme(d.draft));
  }, []);

  if (!theme) return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;

  const uploadBrandImage = async (field: 'logoUrl' | 'faviconUrl', file: File) => {
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'branding');
      const res = await api<{ asset: { public_url: string } }>('/api/admin/cms/media/upload', {
        method: 'POST',
        body: fd,
      });
      const next = { ...theme, [field]: res.asset.public_url };
      setTheme(next);
      // Save draft immediately so preview updates right away
      await api('/api/admin/cms/theme', { method: 'PUT', body: JSON.stringify({ theme: next, publish: false }) });
      setPreviewKey((k) => k + 1);
      toast(`${field === 'logoUrl' ? 'Logo' : 'Favicon'} uploaded! Click Publish to make it live.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const save = async (publish: boolean) => {
    await api('/api/admin/cms/theme', { method: 'PUT', body: JSON.stringify({ theme, publish }) });
    setPreviewKey((k) => k + 1);
    toast(publish ? 'Theme & logo published live!' : 'Theme draft saved.');
    if (publish) await refreshBootstrap(false);
  };

  return (
    <div className="grid xl:grid-cols-12 gap-6">
      <div className="xl:col-span-5 bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-4">
        <div className="flex justify-between items-center border-b border-[#E6DAC6] pb-3">
          <h3 className="font-display text-xl font-bold">Theme Customizer</h3>
          <div className="flex gap-2">
            <button onClick={() => save(false)} className="rounded-xl border border-[#E6DAC6] px-3 py-1.5 text-xs font-semibold cursor-pointer">Save Draft</button>
            <button onClick={() => save(true)} className="rounded-full bg-[#C8372D] text-white px-4 py-1.5 text-xs font-semibold cursor-pointer">Publish</button>
          </div>
        </div>

        {/* Brand Logo & Favicon Upload */}
        <div className="rounded-2xl bg-[#FAF5EB] border border-[#E6DAC6] p-3.5 space-y-3 text-xs">
          <div className="font-bold uppercase tracking-wider text-[10px] text-[#665448]">Website Logo & Browser Icon</div>
          <div className="space-y-1.5">
            <div className="font-semibold">Website Logo</div>
            <div className="flex items-center gap-2.5">
              <div className="h-12 w-12 rounded-xl overflow-hidden bg-white border border-[#E6DAC6] flex items-center justify-center shrink-0 p-1">
                <img src={theme.logoUrl || '/favicon.svg'} alt="Current logo" className="max-h-full max-w-full object-contain" />
              </div>
              <input
                value={theme.logoUrl || ''}
                onChange={(e) => setTheme({ ...theme, logoUrl: e.target.value })}
                placeholder="/favicon.svg or uploaded URL"
                className="flex-1 min-w-0 rounded-xl border border-[#E6DAC6] bg-white px-2.5 py-2 font-normal"
              />
              <label className="inline-flex items-center gap-1 rounded-xl bg-[#241A15] text-white px-3 py-2 font-semibold cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                {uploadingField === 'logoUrl' ? '…' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadBrandImage('logoUrl', f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold">Favicon (Browser Tab Icon)</div>
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg overflow-hidden bg-white border border-[#E6DAC6] flex items-center justify-center shrink-0 p-1">
                <img src={theme.faviconUrl || '/favicon.svg'} alt="Favicon" className="max-h-full max-w-full object-contain" />
              </div>
              <input
                value={theme.faviconUrl || ''}
                onChange={(e) => setTheme({ ...theme, faviconUrl: e.target.value })}
                placeholder="/favicon.svg or uploaded URL"
                className="flex-1 min-w-0 rounded-xl border border-[#E6DAC6] bg-white px-2.5 py-1.5 font-normal"
              />
              <label className="inline-flex items-center gap-1 rounded-xl border border-[#E6DAC6] bg-white px-3 py-1.5 font-semibold cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                {uploadingField === 'faviconUrl' ? '…' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadBrandImage('faviconUrl', f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
          <p className="text-[10px] text-[#665448]">Upload PNG, JPG, WebP, or SVG (up to 700 KB). Click <strong>Publish</strong> to update the logo live everywhere.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="font-semibold">Brand Name<input value={theme.brandName} onChange={(e) => setTheme({ ...theme, brandName: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-3 py-2 font-normal" /></label>
          <label className="font-semibold">Tagline<input value={theme.tagline} onChange={(e) => setTheme({ ...theme, tagline: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-3 py-2 font-normal" /></label>
          <label className="font-semibold">Primary Color<input type="color" value={theme.primaryColor} onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#E6DAC6]" /></label>
          <label className="font-semibold">Secondary Color<input type="color" value={theme.secondaryColor} onChange={(e) => setTheme({ ...theme, secondaryColor: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#E6DAC6]" /></label>
          <label className="font-semibold">Accent Color<input type="color" value={theme.accentColor} onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#E6DAC6]" /></label>
          <label className="font-semibold">Background<input type="color" value={theme.backgroundColor} onChange={(e) => setTheme({ ...theme, backgroundColor: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#E6DAC6]" /></label>
          <label className="font-semibold">Heading Font
            <select value={theme.headingFont} onChange={(e) => setTheme({ ...theme, headingFont: e.target.value as any })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-2.5 py-2 font-normal">
              <option>Fraunces</option><option>Playfair Display</option><option>DM Serif Display</option><option>DM Sans</option>
            </select>
          </label>
          <label className="font-semibold">Button Style
            <select value={theme.buttonStyle} onChange={(e) => setTheme({ ...theme, buttonStyle: e.target.value as any })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-2.5 py-2 font-normal">
              <option value="pill">Pill</option><option value="rounded">Rounded</option><option value="sharp">Sharp</option>
            </select>
          </label>
          <label className="font-semibold">Footer Style
            <select value={theme.footerStyle} onChange={(e) => setTheme({ ...theme, footerStyle: e.target.value as any })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-2.5 py-2 font-normal">
              <option value="dark-espresso">Dark Espresso</option><option value="warm-cream">Warm Cream</option>
            </select>
          </label>
          <label className="font-semibold">Theme Mode
            <select value={theme.mode} onChange={(e) => setTheme({ ...theme, mode: e.target.value as any })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-2.5 py-2 font-normal">
              <option value="light">Warm Light</option><option value="warm-dark">Warm Dark</option>
            </select>
          </label>
        </div>
        <label className="block text-xs font-semibold">Announcement Bar Text
          <input value={theme.announcementText} onChange={(e) => setTheme({ ...theme, announcementText: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-3 py-2 font-normal text-sm" />
        </label>
        <div className="flex gap-4 text-xs font-semibold">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={theme.announcementEnabled} onChange={(e) => setTheme({ ...theme, announcementEnabled: e.target.checked })} className="accent-[#C8372D]" /> Show Announcement</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={theme.animationsEnabled} onChange={(e) => setTheme({ ...theme, animationsEnabled: e.target.checked })} className="accent-[#C8372D]" /> Animations</label>
        </div>
      </div>

      {/* Live Preview */}
      <div className="xl:col-span-7 bg-white rounded-2xl border border-[#E6DAC6] p-4 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#665448]">Live Responsive Preview</span>
          <div className="flex gap-1 bg-[#FAF5EB] p-1 rounded-xl">
            <button onClick={() => setViewport('desktop')} className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'desktop' ? 'bg-white shadow' : ''}`}><Monitor className="h-4 w-4" /></button>
            <button onClick={() => setViewport('tablet')} className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'tablet' ? 'bg-white shadow' : ''}`}><Tablet className="h-4 w-4" /></button>
            <button onClick={() => setViewport('mobile')} className={`p-1.5 rounded-lg cursor-pointer ${viewport === 'mobile' ? 'bg-white shadow' : ''}`}><Smartphone className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="flex-1 grid place-items-center bg-[#EFE6D7] rounded-xl p-3 overflow-hidden">
          <iframe
            key={previewKey}
            title="Theme preview"
            src={`/?preview=1&t=${previewKey}`}
            className={`h-[560px] bg-white rounded-xl shadow-lg border border-[#D9C8AE] transition-all ${
              viewport === 'mobile' ? 'w-[375px]' : viewport === 'tablet' ? 'w-[768px]' : 'w-full'
            }`}
          />
        </div>
      </div>
    </div>
  );
}

export function AdminNavigation() {
  const { toast, refreshBootstrap } = useStore();
  const [items, setItems] = useState<NavItem[]>([]);
  const [form, setForm] = useState({ location: 'header' as NavItem['location'], label: '', url: '', display_order: 10 });
  const load = () => api<{ items: NavItem[] }>('/api/admin/cms/navigation').then((d) => setItems(d.items));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <form className="bg-white rounded-2xl border border-[#E6DAC6] p-5 grid sm:grid-cols-4 gap-3" onSubmit={async (e) => {
        e.preventDefault();
        await api('/api/admin/cms/navigation', { method: 'POST', body: JSON.stringify(form) });
        toast('Menu item added'); setForm({ ...form, label: '', url: '' }); load(); refreshBootstrap();
      }}>
        <select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value as any })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm">
          <option value="header">Header</option><option value="footer_shop">Footer Shop</option><option value="footer_company">Footer Company</option><option value="footer_legal">Footer Legal</option>
        </select>
        <input required placeholder="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
        <input required placeholder="URL (e.g. /shop)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
        <button className="rounded-full bg-[#C8372D] text-white px-5 py-2 text-sm font-semibold cursor-pointer">+ Add Link</button>
      </form>
      <div className="bg-white rounded-2xl border border-[#E6DAC6] divide-y divide-[#F0E6D7]">
        {items.map((it) => (
          <div key={it.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
            <div><span className="text-[10px] uppercase font-bold bg-[#FAF5EB] px-2 py-0.5 rounded mr-2">{it.location}</span><strong>{it.label}</strong> <span className="text-[#665448] text-xs">{it.url}</span></div>
            <div className="flex gap-2">
              <button onClick={async () => { await api(`/api/admin/cms/navigation/${it.id}`, { method: 'PATCH', body: JSON.stringify({ is_visible: !it.is_visible }) }); load(); refreshBootstrap(); }} className="text-xs px-2.5 py-1 border border-[#E6DAC6] rounded-lg cursor-pointer">{it.is_visible ? 'Hide' : 'Show'}</button>
              <button onClick={async () => { await api(`/api/admin/cms/navigation/${it.id}`, { method: 'DELETE' }); load(); refreshBootstrap(); }} className="text-[#C8372D] p-1 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminMediaLibrary() {
  const { toast } = useStore();
  const [assets, setAssets] = useState<any[]>([]);
  const [folder, setFolder] = useState('products');
  const [uploading, setUploading] = useState(false);

  const load = () => api<{ assets: any[] }>('/api/admin/cms/media').then((d) => setAssets(d.assets));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 flex flex-wrap items-center gap-3">
        <select value={folder} onChange={(e) => setFolder(e.target.value)} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm">
          <option value="products">Products</option><option value="banners">Banners</option><option value="recipes">Recipes</option><option value="general">General</option>
        </select>
        <label className="inline-flex items-center gap-2 rounded-full bg-[#C8372D] text-white px-5 py-2.5 text-sm font-semibold cursor-pointer">
          <Upload className="h-4 w-4" /> {uploading ? 'Uploading to R2…' : 'Upload Image (max 5 MB)'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              try {
                const fd = new FormData();
                fd.append('file', file);
                fd.append('folder', folder);
                await api('/api/admin/cms/media/upload', { method: 'POST', body: fd });
                toast('Image uploaded to Cloudflare R2!');
                load();
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Upload failed', 'error');
              } finally {
                setUploading(false);
                e.target.value = '';
              }
            }}
          />
        </label>
        <span className="text-xs text-[#665448]">Uploaded files are stored persistently in Cloudflare R2 and served via <code>/api/media/...</code></span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
        {assets.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-[#E6DAC6] p-10 text-center text-sm text-[#665448]">
            No custom images uploaded to R2 yet. Built-in editorial assets live in <code>/images/...</code>.
          </div>
        ) : assets.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border border-[#E6DAC6] overflow-hidden">
            <img src={a.public_url} alt={a.alt_text || a.filename} className="w-full aspect-square object-cover" />
            <div className="p-2.5 text-xs space-y-1.5">
              <div className="truncate font-semibold">{a.filename}</div>
              <div className="flex justify-between">
                <button onClick={() => { navigator.clipboard?.writeText(a.public_url); toast('Copied URL'); }} className="text-[#4A6B3C] font-semibold cursor-pointer">Copy URL</button>
                <button onClick={async () => {
                  try { await api(`/api/admin/cms/media/${a.id}`, { method: 'DELETE' }); load(); toast('Deleted'); }
                  catch (err) { toast(err instanceof Error ? err.message : 'In use', 'error'); }
                }} className="text-[#C8372D] cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
