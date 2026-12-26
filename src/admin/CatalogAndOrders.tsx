import React, { useEffect, useState } from 'react';
import { Archive, Copy, Download, Edit3, MessageCircle, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, rupeesToPaise, paiseToRupees } from '../shared/money';
import { ORDER_STATUS_META } from '../shared/constants';
import { buildWhatsAppUrl } from '../shared/whatsapp';
import { useStore } from '../context/StoreContext';
import type { Category, OrderStatus, Product, ProductLine } from '../shared/types';

export function AdminOrders() {
  const { toast } = useStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [upd, setUpd] = useState({ status: '', payment_status: '', courier_name: '', tracking_number: '', tracking_url: '', internal_notes: '' });

  const load = () => {
    const qs = new URLSearchParams();
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (search) qs.set('search', search);
    api<{ orders: any[] }>(`/api/admin/orders?${qs}`).then((d) => setOrders(d.orders));
  };
  useEffect(() => { load(); }, [statusFilter, search]);

  const openOrder = async (id: number) => {
    const d = await api<{ order: any }>(`/api/admin/orders/${id}`);
    setSelected(d.order);
    setUpd({
      status: d.order.status,
      payment_status: d.order.payment_status,
      courier_name: d.order.courier_name || '',
      tracking_number: d.order.tracking_number || '',
      tracking_url: d.order.tracking_url || '',
      internal_notes: d.order.internal_notes || '',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#665448]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, name, phone..." className="rounded-xl border border-[#E6DAC6] bg-white pl-9 pr-3 py-2 text-sm outline-none" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-[#E6DAC6] bg-white px-3 py-2 text-sm">
            <option value="all">All Statuses</option>
            {Object.entries(ORDER_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <a href="/api/admin/orders/export.csv" className="inline-flex items-center gap-1.5 rounded-xl bg-[#241A15] text-white px-4 py-2 text-xs font-semibold">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </a>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DAC6] overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead className="bg-[#FAF5EB] text-xs uppercase text-[#665448]">
            <tr>
              <th className="text-left p-3.5">Order</th>
              <th className="text-left p-3.5">Customer</th>
              <th className="text-left p-3.5">City / PIN</th>
              <th className="text-left p-3.5">Payment</th>
              <th className="text-left p-3.5">Status</th>
              <th className="text-right p-3.5">Total</th>
              <th className="p-3.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E6D7]">
            {orders.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#665448]">No orders found.</td></tr>
            ) : orders.map((o) => {
              const m = ORDER_STATUS_META[o.status as OrderStatus];
              return (
                <tr key={o.id} className="hover:bg-[#FAF5EB]/60">
                  <td className="p-3.5"><div className="font-mono-num font-bold text-xs">{o.order_number}</div><div className="text-[11px] text-[#665448]">{o.placed_at.slice(0, 16)}</div></td>
                  <td className="p-3.5"><div className="font-medium">{o.customer_name}</div><div className="text-[11px] text-[#665448]">{o.customer_phone}</div></td>
                  <td className="p-3.5 text-xs">{o.city}, {o.pincode}</td>
                  <td className="p-3.5 text-xs uppercase">{o.payment_method} <span className="text-[#665448]">({o.payment_status})</span></td>
                  <td className="p-3.5"><span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: m?.bg, color: m?.color }}>{m?.label || o.status}</span></td>
                  <td className="p-3.5 text-right font-mono-num font-bold">{formatINR(o.total_paise)}</td>
                  <td className="p-3.5 text-right"><button onClick={() => openOrder(o.id)} className="text-xs font-semibold text-[#C8372D] hover:underline cursor-pointer">Manage</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#E6DAC6] pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold">{selected.order_number}</h3>
                <p className="text-xs text-[#665448]">{selected.customer_name} • {selected.customer_email} • {selected.customer_phone}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1.5 cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <div className="text-xs bg-[#FAF5EB] p-3.5 rounded-xl space-y-2">
              <div><strong>Shipping Address:</strong> {selected.shipping_address_line1} {selected.shipping_address_line2 || ''}, {selected.city}, {selected.state} – {selected.pincode}</div>
              {(() => {
                const waUrl = buildWhatsAppUrl(
                  selected.customer_phone,
                  [
                    `Hello ${selected.customer_name}, update on your Ekta Food Products order ${selected.order_number}:`,
                    `Status: ${ORDER_STATUS_META[selected.status as OrderStatus]?.label || selected.status}`,
                    `Total: ${formatINR(selected.total_paise)}`,
                    selected.courier_name ? `Courier: ${selected.courier_name}` : '',
                    selected.tracking_number ? `Tracking No: ${selected.tracking_number}` : '',
                    selected.tracking_url ? `Track here: ${selected.tracking_url}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n')
                );
                return waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] hover:bg-[#1FB858] text-white px-3.5 py-1.5 text-[11px] font-semibold"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Message Customer on WhatsApp
                  </a>
                ) : null;
              })()}
            </div>
            <div className="divide-y divide-[#F0E6D7] text-sm">
              {selected.items?.map((it: any) => (
                <div key={it.id} className="py-2 flex justify-between">
                  <span>{it.product_name_snapshot} ({it.variant_label_snapshot}) × {it.quantity}</span>
                  <span className="font-mono-num font-semibold">{formatINR(it.line_total_paise)}</span>
                </div>
              ))}
              <div className="pt-2 flex justify-between font-bold"><span>Total</span><span className="font-mono-num">{formatINR(selected.total_paise)}</span></div>
            </div>
            <div className="space-y-3 border-t border-[#E6DAC6] pt-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold">Order Status
                  <select value={upd.status} onChange={(e) => setUpd({ ...upd, status: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm font-normal">
                    {Object.entries(ORDER_STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold">Payment Status
                  <select value={upd.payment_status} onChange={(e) => setUpd({ ...upd, payment_status: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm font-normal">
                    {['pending', 'authorized', 'paid', 'failed', 'refunded', 'partial_refund'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
              </div>
              <input placeholder="Courier Name" value={upd.courier_name} onChange={(e) => setUpd({ ...upd, courier_name: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
              <input placeholder="Tracking / AWB Number" value={upd.tracking_number} onChange={(e) => setUpd({ ...upd, tracking_number: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
              <input placeholder="Tracking URL" value={upd.tracking_url} onChange={(e) => setUpd({ ...upd, tracking_url: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
              <textarea rows={2} placeholder="Internal admin notes..." value={upd.internal_notes} onChange={(e) => setUpd({ ...upd, internal_notes: e.target.value })} className="w-full rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
              <button
                onClick={async () => {
                  await api(`/api/admin/orders/${selected.id}`, { method: 'PATCH', body: JSON.stringify(upd) });
                  toast('Order updated');
                  load();
                  openOrder(selected.id);
                }}
                className="w-full rounded-full bg-[#C8372D] text-white py-2.5 text-sm font-semibold cursor-pointer"
              >
                Save Order Changes
              </button>
            </div>
            <div className="border-t border-[#E6DAC6] pt-3">
              <h4 className="font-bold text-xs uppercase text-[#665448] mb-2">History</h4>
              <div className="space-y-1.5 text-xs">
                {selected.history?.map((h: any) => (
                  <div key={h.id} className="text-[#665448]">{h.created_at.slice(0, 16)} — <strong>{h.to_status}</strong> {h.note ? `(${h.note})` : ''}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ImageUploadField({
  label,
  value,
  folder,
  onChange,
}: {
  label: string;
  value: string;
  folder: string;
  onChange: (url: string) => void;
}) {
  const { toast } = useStore();
  const [uploading, setUploading] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-[#241A15]">{label}</div>
      <div className="flex items-center gap-2.5">
        <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#EADCC8] border border-[#E6DAC6] shrink-0">
          {value ? <img src={value} alt={label} className="w-full h-full object-cover" /> : null}
        </div>
        <input
          placeholder="/images/... or uploaded URL"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-xs"
        />
        <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#241A15] hover:bg-[#3A2B23] text-white px-3 py-2 text-xs font-semibold cursor-pointer shrink-0">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploading ? 'Uploading…' : 'Upload'}</span>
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
                const res = await api<{ asset: { public_url: string } }>('/api/admin/cms/media/upload', {
                  method: 'POST',
                  body: fd,
                });
                onChange(res.asset.public_url);
                toast('Image uploaded!');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Upload failed', 'error');
              } finally {
                setUploading(false);
                e.target.value = '';
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}

export function AdminProductLines() {
  const { toast, refreshBootstrap } = useStore();
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [editingLine, setEditingLine] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    tagline: '',
    description: '',
    hero_image_url: '/images/cat-combo.jpg',
    card_image_url: '/images/cat-combo.jpg',
    accent_color: '#D99B26',
    cta_label: 'Explore Products',
    coming_soon: false,
  });

  const load = () => api<{ productLines: ProductLine[] }>('/api/admin/cms/product-lines').then((d) => setLines(d.productLines));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-4">
        <div>
          <h3 className="font-display text-xl font-bold">Product Lines / Store Departments</h3>
          <p className="text-xs text-[#665448] mt-0.5">
            Create or edit any food line — Pasta, Popcorn, Noodles, Sauces, Namkeen, or anything you launch next. Click <strong>Edit</strong> on any line below to upload a custom image, change colors, tagline, or text.
          </p>
        </div>
        <form
          className="space-y-3 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await api<{ slug: string }>('/api/admin/cms/product-lines', {
                method: 'POST',
                body: JSON.stringify({ ...form, display_order: lines.length + 1 }),
              });
              toast(`Created "${form.name}" at /line/${res.slug}!`);
              setForm({ name: '', tagline: '', description: '', hero_image_url: '/images/cat-combo.jpg', card_image_url: '/images/cat-combo.jpg', accent_color: '#D99B26', cta_label: 'Explore Products', coming_soon: false });
              await load();
              await refreshBootstrap(false);
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Unable to create product line', 'error');
            }
          }}
        >
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required placeholder="Line Name (e.g. Popcorn)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
            <input placeholder="Tagline (e.g. Crunchy Movie Snacks)" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
            <input placeholder="CTA Label (e.g. Enter Popcorn)" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
            <div className="flex items-center gap-2">
              <input type="color" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className="h-10 w-12 rounded-xl border border-[#E6DAC6]" title="Brand accent color" />
              <label className="text-xs font-medium flex items-center gap-1.5"><input type="checkbox" checked={form.coming_soon} onChange={(e) => setForm({ ...form, coming_soon: e.target.checked })} className="accent-[#C8372D]" /> Soon</label>
              <button type="submit" className="ml-auto rounded-full bg-[#C8372D] text-white px-4 py-2 text-xs font-semibold cursor-pointer">+ Add Line</button>
            </div>
          </div>
          <ImageUploadField
            label="Line Image (upload from device up to 700 KB, or paste URL)"
            value={form.card_image_url}
            folder="product-lines"
            onChange={(url) => setForm({ ...form, card_image_url: url, hero_image_url: url })}
          />
        </form>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {lines.map((pl) => (
          <div key={pl.id} className="bg-white rounded-2xl border border-[#E6DAC6] overflow-hidden flex flex-col">
            <div className="relative h-40 bg-[#EADCC8]">
              <img src={pl.card_image_url || pl.hero_image_url || '/images/cat-combo.jpg'} alt={pl.name} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase text-white" style={{ backgroundColor: pl.accent_color }}>
                {pl.coming_soon ? 'Coming Soon' : 'Live'}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col gap-2">
              <div>
                <div className="font-display text-xl font-bold">{pl.name}</div>
                <div className="text-xs text-[#665448]">
                  <code>/line/{pl.slug}</code> • {pl.category_count ?? 0} categories • {pl.product_count ?? 0} products
                </div>
                {pl.tagline && <div className="text-xs text-[#665448] mt-1">{pl.tagline}</div>}
              </div>
              <div className="mt-auto pt-3 flex flex-wrap gap-1.5 text-xs">
                <button
                  onClick={() =>
                    setEditingLine({
                      ...pl,
                      coming_soon: Boolean(pl.coming_soon),
                      is_visible: Boolean(pl.is_visible),
                      card_image_url: pl.card_image_url || '',
                      hero_image_url: pl.hero_image_url || '',
                      tagline: pl.tagline || '',
                      description: pl.description || '',
                      cta_label: pl.cta_label || `Enter ${pl.name} Store`,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D] text-white px-3 py-1.5 font-semibold cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit / Change Image
                </button>
                <a href={`/line/${pl.slug}`} target="_blank" rel="noreferrer" className="rounded-lg border border-[#E6DAC6] px-2.5 py-1.5 font-semibold hover:bg-[#FAF5EB]">View</a>
                <button
                  onClick={async () => {
                    await api(`/api/admin/cms/product-lines/${pl.id}`, { method: 'PATCH', body: JSON.stringify({ coming_soon: !pl.coming_soon }) });
                    toast(pl.coming_soon ? `${pl.name} marked LIVE!` : `${pl.name} set to Coming Soon`);
                    await load();
                    await refreshBootstrap(false);
                  }}
                  className="rounded-lg border border-[#E6DAC6] px-2.5 py-1.5 font-semibold cursor-pointer"
                >
                  {pl.coming_soon ? 'Launch Live' : 'Set Soon'}
                </button>
                <button
                  onClick={async () => {
                    await api(`/api/admin/cms/product-lines/${pl.id}`, { method: 'PATCH', body: JSON.stringify({ is_visible: !pl.is_visible }) });
                    await load();
                    await refreshBootstrap(false);
                  }}
                  className="rounded-lg border border-[#E6DAC6] px-2.5 py-1.5 cursor-pointer"
                >
                  {pl.is_visible ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`Delete product line "${pl.name}"? Products remain safe and unlinked.`)) return;
                    await api(`/api/admin/cms/product-lines/${pl.id}`, { method: 'DELETE' });
                    await load();
                    await refreshBootstrap(false);
                  }}
                  className="ml-auto p-1.5 text-[#C8372D] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editingLine && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={() => setEditingLine(null)}>
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b border-[#E6DAC6] pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold">Edit Product Line</h3>
                <p className="text-xs text-[#665448]">Changes go live on <code>/</code> and <code>/line/{editingLine.slug}</code> immediately after saving.</p>
              </div>
              <button onClick={() => setEditingLine(null)} className="p-1 cursor-pointer"><X className="h-5 w-5" /></button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold">Line Name
                  <input value={editingLine.name} onChange={(e) => setEditingLine({ ...editingLine, name: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold">URL Slug
                  <input value={editingLine.slug} onChange={(e) => setEditingLine({ ...editingLine, slug: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
                </label>
              </div>

              <ImageUploadField
                label="Homepage Card Image"
                value={editingLine.card_image_url}
                folder="product-lines"
                onChange={(url) => setEditingLine({ ...editingLine, card_image_url: url })}
              />

              <ImageUploadField
                label="Dedicated Line Page Hero Banner Image"
                value={editingLine.hero_image_url}
                folder="product-lines"
                onChange={(url) => setEditingLine({ ...editingLine, hero_image_url: url })}
              />

              <div className="text-[11px] text-[#665448]">
                <div className="font-semibold mb-1.5">Quick-pick built-in images:</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    '/images/hero-pasta-feast.jpg',
                    '/images/hero-masala-pasta.jpg',
                    '/images/hero-family-pasta.jpg',
                    '/images/cat-combo.jpg',
                    '/images/cat-penne.jpg',
                    '/images/cat-fusilli.jpg',
                    '/images/cat-macaroni.jpg',
                    '/images/cat-vermicelli.jpg',
                    '/images/story-wheat-to-plate.jpg',
                  ].map((img) => (
                    <button
                      type="button"
                      key={img}
                      onClick={() => setEditingLine({ ...editingLine, card_image_url: img, hero_image_url: img })}
                      className={`h-10 w-10 rounded-lg overflow-hidden border-2 cursor-pointer ${editingLine.card_image_url === img ? 'border-[#C8372D]' : 'border-transparent'}`}
                      title={img}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <label className="block text-xs font-semibold">Tagline
                <input value={editingLine.tagline} onChange={(e) => setEditingLine({ ...editingLine, tagline: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
              </label>

              <label className="block text-xs font-semibold">Description
                <textarea rows={3} value={editingLine.description} onChange={(e) => setEditingLine({ ...editingLine, description: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs font-semibold col-span-2">Button Label
                  <input value={editingLine.cta_label} onChange={(e) => setEditingLine({ ...editingLine, cta_label: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold">Accent Color
                  <input type="color" value={editingLine.accent_color || '#C8372D'} onChange={(e) => setEditingLine({ ...editingLine, accent_color: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#E6DAC6]" />
                </label>
                <label className="text-xs font-semibold">Order
                  <input type="number" value={editingLine.display_order ?? 1} onChange={(e) => setEditingLine({ ...editingLine, display_order: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
                </label>
              </div>

              <div className="flex gap-5 text-xs font-semibold pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editingLine.coming_soon} onChange={(e) => setEditingLine({ ...editingLine, coming_soon: e.target.checked })} className="accent-[#C8372D] h-4 w-4" />
                  Mark as Coming Soon
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editingLine.is_visible} onChange={(e) => setEditingLine({ ...editingLine, is_visible: e.target.checked })} className="accent-[#C8372D] h-4 w-4" />
                  Visible on Storefront
                </label>
              </div>
            </div>

            <button
              onClick={async () => {
                try {
                  await api(`/api/admin/cms/product-lines/${editingLine.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                      name: editingLine.name,
                      slug: editingLine.slug,
                      tagline: editingLine.tagline,
                      description: editingLine.description,
                      card_image_url: editingLine.card_image_url,
                      hero_image_url: editingLine.hero_image_url,
                      cta_label: editingLine.cta_label,
                      accent_color: editingLine.accent_color,
                      display_order: Number(editingLine.display_order || 1),
                      coming_soon: Boolean(editingLine.coming_soon),
                      is_visible: Boolean(editingLine.is_visible),
                    }),
                  });
                  toast(`${editingLine.name} updated live!`);
                  setEditingLine(null);
                  await load();
                  await refreshBootstrap(false);
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Unable to save product line', 'error');
                }
              }}
              className="w-full rounded-full bg-[#C8372D] text-white py-3 text-sm font-semibold cursor-pointer"
            >
              Save Changes Live
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminProducts() {
  const { toast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productLines, setProductLines] = useState<ProductLine[]>([]);
  const [editing, setEditing] = useState<any>(null);

  const load = () => {
    api<{ products: Product[] }>('/api/admin/products').then((d) => setProducts(d.products));
    api<{ categories: Category[] }>('/api/admin/categories').then((d) => setCategories(d.categories));
    api<{ productLines: ProductLine[] }>('/api/admin/cms/product-lines').then((d) => setProductLines(d.productLines));
  };
  useEffect(() => { load(); }, []);

  const startNew = () => {
    setEditing({
      name: '', sku: `EKT-${Date.now().toString().slice(-4)}`, slug: '',
      product_line_id: productLines[0]?.id ?? null, category_id: categories[0]?.id ?? null,
      short_description: '', description: '', ingredients: '', allergen_info: '', cooking_instructions: '',
      cooking_time_minutes: 10, storage_instructions: '', shelf_life: '', veg_type: 'veg', tax_rate_bps: 500,
      badges: [], is_visible: true, is_featured: false, is_bestseller: false, is_new_arrival: true, is_demo: false,
      variants: [{ label: '500g', sku: `EKT-VAR-${Date.now().toString().slice(-4)}`, weight_grams: 500, mrp_rupees: '149', sale_rupees: '129', is_default: true, stock_qty: 50, low_stock_threshold: 15 }],
      images: [{ url: '/images/cat-penne.jpg', alt_text: '', image_type: 'primary' }],
    });
  };

  const startEdit = (p: Product) => {
    setEditing({
      ...p,
      is_visible: Boolean(p.is_visible), is_featured: Boolean(p.is_featured),
      is_bestseller: Boolean(p.is_bestseller), is_new_arrival: Boolean(p.is_new_arrival), is_demo: Boolean(p.is_demo),
      variants: p.variants.map((v) => ({ ...v, mrp_rupees: paiseToRupees(v.mrp_paise), sale_rupees: paiseToRupees(v.sale_price_paise), is_default: Boolean(v.is_default) })),
      images: p.images.length ? p.images : [{ url: '/images/cat-penne.jpg', alt_text: p.name, image_type: 'primary' }],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-sm text-[#665448]">{products.length} active products</p>
        <div className="flex gap-2">
          <a href="/api/admin/products/export.csv" className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E6DAC6] px-4 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" /> CSV</a>
          <button onClick={startNew} className="inline-flex items-center gap-1.5 rounded-full bg-[#C8372D] text-white px-5 py-2 text-xs font-semibold cursor-pointer"><Plus className="h-4 w-4" /> Add Product</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DAC6] overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-[#FAF5EB] text-xs uppercase text-[#665448]">
            <tr><th className="text-left p-3.5">Product</th><th className="text-left p-3.5">Category</th><th className="text-left p-3.5">Variants</th><th className="text-left p-3.5">Visibility</th><th className="text-right p-3.5">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#F0E6D7]">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3.5 flex items-center gap-3">
                  <img src={p.primary_image || '/images/cat-penne.jpg'} alt={p.name} className="h-11 w-11 rounded-lg object-cover shrink-0" />
                  <div><div className="font-semibold">{p.name}</div><div className="text-[11px] text-[#665448] font-mono-num">{p.sku}</div></div>
                </td>
                <td className="p-3.5 text-xs">{p.category_name || '—'}</td>
                <td className="p-3.5 text-xs">{p.variants.map((v) => `${v.label}: ${formatINR(v.sale_price_paise)} (${v.available_qty})`).join(' • ')}</td>
                <td className="p-3.5 text-xs">{p.is_visible ? <span className="text-[#2F5D3A] font-semibold">Visible</span> : <span className="text-[#665448]">Hidden</span>}{p.is_demo ? ' • Demo' : ''}</td>
                <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                  <button onClick={() => startEdit(p)} className="p-1.5 hover:bg-[#FAF5EB] rounded-lg cursor-pointer" title="Edit"><Edit3 className="h-4 w-4" /></button>
                  <button onClick={async () => { await api(`/api/admin/products/${p.id}/duplicate`, { method: 'POST' }); toast('Duplicated'); load(); }} className="p-1.5 hover:bg-[#FAF5EB] rounded-lg cursor-pointer" title="Duplicate"><Copy className="h-4 w-4" /></button>
                  <button onClick={async () => { if (!confirm(`Archive "${p.name}"?`)) return; await api(`/api/admin/products/${p.id}/archive`, { method: 'POST' }); toast('Archived'); load(); }} className="p-1.5 hover:bg-[#FDECEC] text-[#C8372D] rounded-lg cursor-pointer" title="Archive"><Archive className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={() => setEditing(null)}>
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b border-[#E6DAC6] pb-3">
              <h3 className="font-display text-2xl font-bold">{editing.id ? 'Edit Product' : 'New Product'}</h3>
              <button onClick={() => setEditing(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <input placeholder="Product Name *" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <input placeholder="SKU *" value={editing.sku} onChange={(e) => setEditing({ ...editing, sku: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <select value={editing.product_line_id ?? ''} onChange={(e) => setEditing({ ...editing, product_line_id: e.target.value ? Number(e.target.value) : null })} className="rounded-xl border border-[#E6DAC6] px-3 py-2">
                <option value="">No Product Line</option>
                {productLines.map((pl) => <option key={pl.id} value={pl.id}>Line: {pl.name}</option>)}
              </select>
              <select value={editing.category_id ?? ''} onChange={(e) => setEditing({ ...editing, category_id: e.target.value ? Number(e.target.value) : null })} className="rounded-xl border border-[#E6DAC6] px-3 py-2">
                <option value="">No Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.product_line_name ? ` (${c.product_line_name})` : ''}</option>)}
              </select>
              <input type="number" placeholder="Cook time (mins)" value={editing.cooking_time_minutes ?? ''} onChange={(e) => setEditing({ ...editing, cooking_time_minutes: e.target.value ? Number(e.target.value) : null })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <input placeholder="Short description" value={editing.short_description || ''} onChange={(e) => setEditing({ ...editing, short_description: e.target.value })} className="sm:col-span-2 rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <textarea rows={3} placeholder="Full description" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="sm:col-span-2 rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <input placeholder="Ingredients declaration" value={editing.ingredients || ''} onChange={(e) => setEditing({ ...editing, ingredients: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <input placeholder="Shelf life" value={editing.shelf_life || ''} onChange={(e) => setEditing({ ...editing, shelf_life: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2" />
              <div className="sm:col-span-2">
                <ImageUploadField
                  label="Primary Product Image"
                  value={editing.images[0]?.url || ''}
                  folder="products"
                  onChange={(url) => setEditing({ ...editing, images: [{ ...editing.images[0], url }, ...editing.images.slice(1)] })}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium">
              {(['is_visible', 'is_featured', 'is_bestseller', 'is_new_arrival', 'is_demo'] as const).map((k) => (
                <label key={k} className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(editing[k])} onChange={(e) => setEditing({ ...editing, [k]: e.target.checked })} className="accent-[#C8372D]" /> {k.replace('is_', '').replace('_', ' ')}</label>
              ))}
            </div>
            <div className="border-t border-[#E6DAC6] pt-3 space-y-2">
              <div className="flex justify-between items-center"><h4 className="font-bold text-sm">Weight Variants</h4><button type="button" onClick={() => setEditing({ ...editing, variants: [...editing.variants, { label: '1kg', sku: `${editing.sku}-${editing.variants.length + 1}`, weight_grams: 1000, mrp_rupees: '250', sale_rupees: '219', is_default: false, stock_qty: 50, low_stock_threshold: 15 }] })} className="text-xs font-semibold text-[#C8372D] cursor-pointer">+ Add Variant</button></div>
              {editing.variants.map((v: any, idx: number) => (
                <div key={idx} className="grid grid-cols-5 gap-2 text-xs bg-[#FAF5EB] p-2.5 rounded-xl">
                  <input placeholder="Weight (500g)" value={v.label} onChange={(e) => { const vs = [...editing.variants]; vs[idx].label = e.target.value; setEditing({ ...editing, variants: vs }); }} className="rounded-lg border border-[#E6DAC6] bg-white px-2 py-1.5" />
                  <input placeholder="SKU" value={v.sku} onChange={(e) => { const vs = [...editing.variants]; vs[idx].sku = e.target.value; setEditing({ ...editing, variants: vs }); }} className="rounded-lg border border-[#E6DAC6] bg-white px-2 py-1.5" />
                  <input placeholder="MRP ₹" value={v.mrp_rupees} onChange={(e) => { const vs = [...editing.variants]; vs[idx].mrp_rupees = e.target.value; setEditing({ ...editing, variants: vs }); }} className="rounded-lg border border-[#E6DAC6] bg-white px-2 py-1.5" />
                  <input placeholder="Sale ₹" value={v.sale_rupees} onChange={(e) => { const vs = [...editing.variants]; vs[idx].sale_rupees = e.target.value; setEditing({ ...editing, variants: vs }); }} className="rounded-lg border border-[#E6DAC6] bg-white px-2 py-1.5" />
                  <input type="number" placeholder="Stock" value={v.stock_qty} onChange={(e) => { const vs = [...editing.variants]; vs[idx].stock_qty = Number(e.target.value); setEditing({ ...editing, variants: vs }); }} className="rounded-lg border border-[#E6DAC6] bg-white px-2 py-1.5" />
                </div>
              ))}
            </div>
            <button
              onClick={async () => {
                const payload = {
                  ...editing,
                  variants: editing.variants.map((v: any) => ({
                    id: v.id, label: v.label, sku: v.sku, weight_grams: Number(v.weight_grams || 500),
                    mrp_paise: rupeesToPaise(v.mrp_rupees), sale_price_paise: rupeesToPaise(v.sale_rupees),
                    is_default: Boolean(v.is_default), stock_qty: Number(v.stock_qty || 0), low_stock_threshold: Number(v.low_stock_threshold || 15),
                  })),
                };
                try {
                  if (editing.id) await api(`/api/admin/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
                  else await api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
                  toast('Product saved!');
                  setEditing(null);
                  load();
                } catch (err) {
                  toast(err instanceof Error ? err.message : 'Save failed', 'error');
                }
              }}
              className="w-full rounded-full bg-[#C8372D] text-white py-3 text-sm font-semibold cursor-pointer"
            >
              Save Product
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCategories() {
  const { toast } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [productLines, setProductLines] = useState<ProductLine[]>([]);
  const [form, setForm] = useState<{ name: string; description: string; image_url: string; product_line_id: number | null; display_order: number }>({ name: '', description: '', image_url: '/images/cat-combo.jpg', product_line_id: null, display_order: 1 });
  const load = () => {
    api<{ categories: Category[] }>('/api/admin/categories').then((d) => setCategories(d.categories));
    api<{ productLines: ProductLine[] }>('/api/admin/cms/product-lines').then((d) => {
      setProductLines(d.productLines);
      setForm((f) => ({ ...f, product_line_id: f.product_line_id ?? d.productLines[0]?.id ?? null }));
    });
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <form className="bg-white rounded-2xl border border-[#E6DAC6] p-5 grid sm:grid-cols-5 gap-3" onSubmit={async (e) => {
        e.preventDefault();
        await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(form) });
        toast('Category created'); setForm({ ...form, name: '', description: '', display_order: categories.length + 1 }); load();
      }}>
        <input required placeholder="Category Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
        <select value={form.product_line_id ?? ''} onChange={(e) => setForm({ ...form, product_line_id: e.target.value ? Number(e.target.value) : null })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm">
          <option value="">Any Line</option>
          {productLines.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
        </select>
        <input placeholder="Short Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
        <input placeholder="Image URL" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
        <button className="rounded-full bg-[#C8372D] text-white px-5 py-2 text-sm font-semibold cursor-pointer">+ Add Category</button>
      </form>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-[#E6DAC6] p-4 flex items-center gap-3">
            <img src={c.image_url || '/images/cat-penne.jpg'} alt={c.name} className="h-14 w-14 rounded-xl object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-bold truncate">{c.name}</div>
              <div className="text-xs text-[#665448]">{c.product_line_name ? `${c.product_line_name} • ` : ''}{c.product_count ?? 0} products • {c.is_visible ? 'Visible' : 'Hidden'}</div>
            </div>
            <div className="flex gap-1">
              <button onClick={async () => { await api(`/api/admin/categories/${c.id}`, { method: 'PATCH', body: JSON.stringify({ is_visible: !c.is_visible }) }); load(); }} className="text-xs px-2 py-1 rounded border border-[#E6DAC6] cursor-pointer">{c.is_visible ? 'Hide' : 'Show'}</button>
              <button onClick={async () => { if (!confirm(`Delete ${c.name}?`)) return; await api(`/api/admin/categories/${c.id}`, { method: 'DELETE' }); load(); }} className="p-1.5 text-[#C8372D] cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventory() {
  const { toast } = useStore();
  const [data, setData] = useState<{ items: any[]; movements: any[] }>({ items: [], movements: [] });
  const load = () => api<{ items: any[]; movements: any[] }>('/api/admin/inventory').then(setData);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-[#FAF5EB] text-xs uppercase text-[#665448]">
            <tr><th className="text-left p-3.5">Product / Variant</th><th className="text-left p-3.5">SKU</th><th className="text-right p-3.5">Stock</th><th className="text-right p-3.5">Reserved</th><th className="text-right p-3.5">Available</th><th className="text-right p-3.5">Quick Adjust</th></tr>
          </thead>
          <tbody className="divide-y divide-[#F0E6D7]">
            {data.items.map((it) => (
              <tr key={it.variant_id}>
                <td className="p-3.5 font-medium">{it.product_name} <span className="text-xs text-[#665448]">({it.variant_label})</span></td>
                <td className="p-3.5 font-mono-num text-xs">{it.sku}</td>
                <td className="p-3.5 text-right font-mono-num">{it.stock_qty}</td>
                <td className="p-3.5 text-right font-mono-num text-[#665448]">{it.reserved_qty}</td>
                <td className="p-3.5 text-right font-mono-num font-bold">{it.available_qty <= 0 ? <span className="text-[#C8372D]">0 (OUT)</span> : it.available_qty <= it.low_stock_threshold ? <span className="text-[#B87714]">{it.available_qty} (LOW)</span> : it.available_qty}</td>
                <td className="p-3.5 text-right space-x-1">
                  <button onClick={async () => { await api('/api/admin/inventory/adjust', { method: 'POST', body: JSON.stringify({ variant_id: it.variant_id, change_qty: 20, reason: 'restock', note: 'Quick +20 restock' }) }); toast('Added +20 stock'); load(); }} className="rounded-lg bg-[#E8F3EA] text-[#2F5D3A] px-2.5 py-1 text-xs font-bold cursor-pointer">+20</button>
                  <button onClick={async () => { await api('/api/admin/inventory/adjust', { method: 'POST', body: JSON.stringify({ variant_id: it.variant_id, change_qty: -5, reason: 'adjustment', note: 'Quick -5 adjustment' }) }); toast('Adjusted -5'); load(); }} className="rounded-lg bg-[#FDECEC] text-[#9E2A22] px-2.5 py-1 text-xs font-bold cursor-pointer">−5</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
        <h3 className="font-display font-bold mb-3">Recent Inventory Movements</h3>
        <div className="space-y-1.5 text-xs max-h-60 overflow-y-auto">
          {data.movements.map((m) => (
            <div key={m.id} className="flex justify-between py-1.5 border-b border-[#F0E6D7]">
              <span>{m.product_name} ({m.variant_label}) — <strong>{m.reason}</strong> {m.note ? `• ${m.note}` : ''}</span>
              <span className={`font-mono-num font-bold ${m.change_qty >= 0 ? 'text-[#2F5D3A]' : 'text-[#C8372D]'}`}>{m.change_qty >= 0 ? `+${m.change_qty}` : m.change_qty}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminCustomers() {
  const [customers, setCustomers] = useState<any[]>([]);
  const load = () => api<{ customers: any[] }>('/api/admin/customers').then((d) => setCustomers(d.customers));
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-[#665448]">{customers.length} registered customer(s)</p>
        <a href="/api/admin/customers/export.csv" className="inline-flex items-center gap-1.5 rounded-xl bg-[#241A15] text-white px-4 py-2 text-xs font-semibold"><Download className="h-3.5 w-3.5" /> Export CSV</a>
      </div>
      <div className="bg-white rounded-2xl border border-[#E6DAC6] overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-[#FAF5EB] text-xs uppercase text-[#665448]">
            <tr><th className="text-left p-3.5">Customer</th><th className="text-left p-3.5">Phone</th><th className="text-right p-3.5">Orders</th><th className="text-right p-3.5">Total Spent</th><th className="text-left p-3.5">Status</th><th className="p-3.5"></th></tr>
          </thead>
          <tbody className="divide-y divide-[#F0E6D7]">
            {customers.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-[#665448]">No customers registered yet.</td></tr> : customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5"><div className="font-semibold">{c.full_name}</div><div className="text-xs text-[#665448]">{c.email}</div></td>
                <td className="p-3.5 text-xs">{c.phone || '—'}</td>
                <td className="p-3.5 text-right font-mono-num">{c.order_count}</td>
                <td className="p-3.5 text-right font-mono-num font-bold">{formatINR(c.total_spent_paise)}</td>
                <td className="p-3.5 text-xs">{c.is_active ? 'Active' : 'Suspended'}</td>
                <td className="p-3.5 text-right"><button onClick={async () => { await api(`/api/admin/customers/${c.id}`, { method: 'PATCH', body: JSON.stringify({ is_active: !c.is_active }) }); load(); }} className="text-xs text-[#C8372D] font-semibold cursor-pointer">{c.is_active ? 'Suspend' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviews() {
  const { toast } = useStore();
  const [reviews, setReviews] = useState<any[]>([]);
  const load = () => api<{ reviews: any[] }>('/api/admin/reviews').then((d) => setReviews(d.reviews));
  useEffect(() => { load(); }, []);

  return (
    <div className="bg-white rounded-2xl border border-[#E6DAC6] divide-y divide-[#F0E6D7]">
      {reviews.length === 0 ? <p className="p-8 text-center text-sm text-[#665448]">No customer reviews submitted yet.</p> : reviews.map((r) => (
        <div key={r.id} className="p-4 flex flex-wrap justify-between gap-4 items-center">
          <div>
            <div className="font-semibold text-sm">{r.product_name} — <span className="text-[#D99B26]">{'★'.repeat(r.rating)}</span></div>
            <div className="text-xs text-[#665448]">{r.author_name} • {r.status.toUpperCase()}</div>
            <p className="text-sm mt-1">{r.comment}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={async () => { await api(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); toast('Review approved'); load(); }} className="rounded-lg bg-[#E8F3EA] text-[#2F5D3A] px-3 py-1.5 text-xs font-bold cursor-pointer">Approve</button>
            <button onClick={async () => { await api(`/api/admin/reviews/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) }); toast('Review rejected'); load(); }} className="rounded-lg bg-[#FDECEC] text-[#9E2A22] px-3 py-1.5 text-xs font-bold cursor-pointer">Reject</button>
          </div>
        </div>
      ))}
    </div>
  );
}
