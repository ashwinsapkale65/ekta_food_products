import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, ExternalLink, PackageSearch } from 'lucide-react';
import { api } from '../lib/api';
import { ORDER_STATUS_META, ORDER_TIMELINE_STEPS } from '../shared/constants';
import { formatINR } from '../shared/money';
import type { OrderStatus } from '../shared/types';
import { useStore } from '../context/StoreContext';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { settings } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api<{ order: any }>('/api/checkout/track', {
        method: 'POST',
        body: JSON.stringify({ order_number: orderNumber.trim(), contact: contact.trim() || undefined }),
      });
      setResult(data.order);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to find order');
    } finally {
      setLoading(false);
    }
  };

  const currentStatus = result?.status as OrderStatus | undefined;
  const activeStep = currentStatus ? ORDER_STATUS_META[currentStatus]?.stepIndex ?? -1 : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="text-center max-w-xl mx-auto mb-10">
        <PackageSearch className="h-10 w-10 text-[var(--ekta-primary)] mx-auto mb-3" />
        <h1 className="font-display text-4xl sm:text-5xl font-bold">Track Your Order</h1>
        <p className="text-sm text-[var(--ekta-muted)] mt-2">
          Enter your order number along with the email address or last 4 digits of your mobile number used at checkout.
        </p>
      </div>

      <form onSubmit={handleTrack} className="surface-card p-6 grid sm:grid-cols-12 gap-3 mb-8">
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. EKT261226-ABC123)"
          className="sm:col-span-5 rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] px-5 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]"
        />
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Email or last 4 digits of phone"
          className="sm:col-span-5 rounded-full border border-[var(--ekta-border)] bg-[#FAF5EB] px-5 py-3 text-sm outline-none focus:border-[var(--ekta-primary)]"
        />
        <button disabled={loading} type="submit" className="sm:col-span-2 btn-brand py-3 px-6 text-sm font-semibold cursor-pointer">
          {loading ? '…' : 'Track'}
        </button>
      </form>

      {error && <div className="rounded-2xl bg-[#FDECEC] border border-[#F3C2BE] text-[#9E2A22] px-5 py-3 text-sm font-medium mb-6">{error}</div>}

      {result && (
        <div className="surface-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ekta-border)] pb-4">
            <div>
              <div className="font-mono-num text-xl font-bold">{result.order_number}</div>
              <div className="text-xs text-[var(--ekta-muted)]">Destination: {result.city}, {result.state} – {result.pincode}</div>
            </div>
            <span
              className="rounded-full px-4 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: ORDER_STATUS_META[result.status as OrderStatus]?.bg || '#F3E9D8',
                color: ORDER_STATUS_META[result.status as OrderStatus]?.color || '#241A15',
              }}
            >
              {result.status_label}
            </span>
          </div>

          {activeStep >= 0 && result.status !== 'delivered' && (
            <div className="rounded-2xl bg-[#FDF5E3] border border-[#E6C993] px-4 py-3 flex items-start gap-2.5 text-xs text-[#6B4A14]">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#B87714]" />
              <span>
                Please note: receiving your order can take a <strong>minimum of 1½ hours (1 hour 30 minutes)</strong> from when you placed it
                {(() => {
                  const raw = result.placed_at as string | undefined;
                  if (!raw) return null;
                  const base = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
                  if (Number.isNaN(base.getTime())) return null;
                  const earliest = new Date(base.getTime() + 90 * 60 * 1000);
                  return <> — earliest expected around <strong>{earliest.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })}</strong></>;
                })()}.
              </span>
            </div>
          )}

          {activeStep >= 0 && (
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[640px] flex items-center justify-between relative">
                <div className="absolute top-4 left-4 right-4 h-0.5 bg-[var(--ekta-border)]" />
                {ORDER_TIMELINE_STEPS.map((st, idx) => {
                  const done = idx <= activeStep;
                  return (
                    <div key={st} className="relative z-10 flex flex-col items-center text-center w-20">
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center border-2 ${
                          done ? 'bg-[#4A6B3C] border-[#4A6B3C] text-white' : 'bg-white border-[var(--ekta-border)] text-[var(--ekta-muted)]'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <span className={`text-[11px] mt-2 leading-tight ${done ? 'font-bold text-[#241A15]' : 'text-[var(--ekta-muted)]'}`}>
                        {ORDER_STATUS_META[st].label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {(result.courier_name || result.tracking_number) && (
            <div className="rounded-2xl bg-[#FAF5EB] border border-[var(--ekta-border)] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <strong>Courier:</strong> {result.courier_name || 'Assigned'} • <strong>AWB:</strong> <span className="font-mono-num">{result.tracking_number || 'Pending'}</span>
              </div>
              {result.tracking_url && (
                <a href={result.tracking_url} target="_blank" rel="noreferrer" className="text-[var(--ekta-primary)] font-semibold inline-flex items-center gap-1 hover:underline">
                  Live Courier Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-2 text-sm">
            <h3 className="font-display text-lg font-bold">Items in This Order</h3>
            {result.items.map((it: any, i: number) => (
              <div key={i} className="flex justify-between py-2 border-b border-[var(--ekta-border)]">
                <span>{it.product_name_snapshot} ({it.variant_label_snapshot}) × {it.quantity}</span>
                <span className="font-mono-num font-semibold">{formatINR(it.line_total_paise, settings.currencySymbol)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-base pt-2">
              <span>Order Total</span>
              <span className="font-mono-num">{formatINR(result.total_paise, settings.currencySymbol)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
