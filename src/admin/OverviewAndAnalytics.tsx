import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { Activity, AlertTriangle, ArrowUpRight, IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../shared/money';
import { ORDER_STATUS_META } from '../shared/constants';
import type { OrderStatus } from '../shared/types';

const COLORS = ['#C8372D', '#4A6B3C', '#D99B26', '#241A15', '#1E5B70'];

export function AdminOverview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api(`/api/admin/dashboard?days=${days}`).then(setData).catch(() => {});
  }, [days]);

  if (!data) return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;
  const k = data.kpis;
  const revDelta = k.prevRevenuePaise > 0 ? Math.round(((k.totalRevenuePaise - k.prevRevenuePaise) / k.prevRevenuePaise) * 100) : null;

  const cards = [
    { label: `Revenue (${days}d)`, value: formatINR(k.totalRevenuePaise), sub: revDelta !== null ? `${revDelta >= 0 ? '+' : ''}${revDelta}% vs prev period` : `Today: ${formatINR(k.todayRevenuePaise)}`, icon: IndianRupee, color: '#C8372D' },
    { label: `Orders (${days}d)`, value: k.totalOrders, sub: `Today: ${k.todayOrders} • Pending: ${k.pendingOrders}`, icon: ShoppingCart, color: '#4A6B3C' },
    { label: 'Avg. Order Value', value: formatINR(k.aovPaise), sub: `Delivered: ${k.deliveredOrders} • Cancelled: ${k.cancelledOrders}`, icon: Package, color: '#D99B26' },
    { label: 'Customers', value: k.totalCustomers, sub: `+${k.newCustomers} new in ${days}d`, icon: Users, color: '#1E5B70' },
    { label: 'Active Visitors (15m)', value: k.activeVisitors, sub: `${k.uniqueVisitors} unique • ${k.conversionRate}% conv.`, icon: Activity, color: '#7D3B18' },
    { label: 'Inventory Alerts', value: k.outOfStock + k.lowStock, sub: `${k.outOfStock} out • ${k.lowStock} low stock`, icon: AlertTriangle, color: k.outOfStock > 0 ? '#9E2A22' : '#4A6B3C' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Store Performance</h2>
          <p className="text-xs text-[#665448]">All figures reflect real collected D1 database records. Zero fabricated metrics.</p>
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-xl border border-[#E6DAC6] bg-white px-3.5 py-2 text-sm font-medium">
          <option value={1}>Today</option>
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-2xl border border-[#E6DAC6] p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#665448]">{c.label}</div>
                <div className="font-display text-3xl font-bold mt-1">{c.value}</div>
                <div className="text-[11px] text-[#665448] mt-1">{c.sub}</div>
              </div>
              <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${c.color}18`, color: c.color }}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display text-lg font-bold mb-4">Revenue Trend</h3>
          {data.revenueSeries.length === 0 ? (
            <div className="h-60 grid place-items-center text-sm text-[#665448]">No orders placed in this date range yet.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenueSeries.map((d: any) => ({ ...d, rupees: Math.round(d.revenue / 100) }))}>
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`₹${v}`, 'Revenue']} />
                  <Area type="monotone" dataKey="rupees" stroke="#C8372D" fill="#C8372D" fillOpacity={0.14} strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display text-lg font-bold mb-4">Payment Mix</h3>
          {data.paymentDistribution.length === 0 ? (
            <div className="h-60 grid place-items-center text-sm text-[#665448]">No payments recorded yet.</div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.paymentDistribution} dataKey="cnt" nameKey="payment_method" cx="50%" cy="50%" outerRadius={80} label>
                    {data.paymentDistribution.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-bold">Recent Orders</h3>
            <button onClick={() => onNavigate('orders')} className="text-xs font-semibold text-[#C8372D] inline-flex items-center gap-0.5 cursor-pointer">View all <ArrowUpRight className="h-3.5 w-3.5" /></button>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-[#665448] py-6 text-center">Orders placed on your storefront will appear here in real time.</p>
          ) : (
            <div className="divide-y divide-[#F0E6D7] text-sm">
              {data.recentOrders.map((o: any) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-num font-semibold text-xs">{o.order_number}</div>
                    <div className="text-xs text-[#665448]">{o.customer_name}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: ORDER_STATUS_META[o.status as OrderStatus]?.bg, color: ORDER_STATUS_META[o.status as OrderStatus]?.color }}>
                      {ORDER_STATUS_META[o.status as OrderStatus]?.label || o.status}
                    </span>
                    <span className="font-mono-num font-bold text-xs">{formatINR(o.total_paise)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-bold">Bestsellers & Quick Stats</h3>
            <span className="text-xs text-[#665448]">Abandoned carts: {k.abandonedCarts}</span>
          </div>
          {data.bestsellers.length === 0 ? (
            <p className="text-sm text-[#665448] py-6 text-center">No sales data yet.</p>
          ) : (
            <div className="divide-y divide-[#F0E6D7] text-sm">
              {data.bestsellers.map((b: any, i: number) => (
                <div key={i} className="py-2.5 flex justify-between">
                  <span className="font-medium truncate">{b.name}</span>
                  <span className="font-mono-num text-xs text-[#665448] shrink-0">{b.qty_sold} sold • {formatINR(b.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api(`/api/admin/analytics?days=${days}`).then(setData).catch(() => {});
  }, [days]);

  if (!data) return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Website Analytics</h2>
          <p className="text-xs text-[#665448]">Privacy-conscious first-party events. Active visitors = distinct visitors in the last 15 minutes (estimate).</p>
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-xl border border-[#E6DAC6] bg-white px-3.5 py-2 text-sm">
          <option value={1}>Today</option>
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5"><div className="text-xs text-[#665448]">Active Now (15m)</div><div className="font-display text-3xl font-bold text-[#4A6B3C] mt-1">{data.summary.activeNow}</div></div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5"><div className="text-xs text-[#665448]">Unique Visitors</div><div className="font-display text-3xl font-bold mt-1">{data.summary.uniqueVisitors}</div></div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5"><div className="text-xs text-[#665448]">Page Views</div><div className="font-display text-3xl font-bold mt-1">{data.summary.pageViews}</div></div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5"><div className="text-xs text-[#665448]">Repeat Customers</div><div className="font-display text-3xl font-bold mt-1">{data.summary.repeatCustomers}</div></div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display text-lg font-bold mb-4">Daily Traffic</h3>
          <div className="h-64">
            {data.dailyViews.length === 0 ? (
              <div className="h-full grid place-items-center text-sm text-[#665448]">Browse the storefront to generate analytics events.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dailyViews}>
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#C8372D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="visitors" fill="#4A6B3C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-3">
          <h3 className="font-display text-lg font-bold">Conversion Funnel</h3>
          {[
            ['Product Views', data.funnel.product_view || 0],
            ['Add to Cart', data.funnel.add_to_cart || 0],
            ['Checkout Started', data.funnel.checkout_started || 0],
            ['Orders Completed', data.funnel.order_completed || 0],
          ].map(([label, val]) => (
            <div key={String(label)} className="flex items-center justify-between text-sm py-2 border-b border-[#F0E6D7]">
              <span>{label}</span>
              <span className="font-mono-num font-bold">{val}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display font-bold mb-3">Top Pages</h3>
          {data.topPages.length === 0 ? <p className="text-xs text-[#665448]">No data yet</p> : data.topPages.map((p: any, i: number) => (
            <div key={i} className="flex justify-between text-xs py-1.5 border-b border-[#F0E6D7]"><span className="truncate">{p.path}</span><strong className="font-mono-num">{p.views}</strong></div>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display font-bold mb-3">Top Viewed Products</h3>
          {data.topProducts.length === 0 ? <p className="text-xs text-[#665448]">No data yet</p> : data.topProducts.map((p: any, i: number) => (
            <div key={i} className="flex justify-between text-xs py-1.5 border-b border-[#F0E6D7]"><span className="truncate">{p.name}</span><strong className="font-mono-num">{p.views}</strong></div>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display font-bold mb-3">Top Search Terms</h3>
          {data.topSearches.length === 0 ? <p className="text-xs text-[#665448]">No data yet</p> : data.topSearches.map((s: any, i: number) => (
            <div key={i} className="flex justify-between text-xs py-1.5 border-b border-[#F0E6D7]"><span>{s.term}</span><strong className="font-mono-num">{s.count}</strong></div>
          ))}
        </div>
      </div>
    </div>
  );
}
