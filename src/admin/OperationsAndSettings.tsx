import React, { useEffect, useState } from 'react';
import { Trash2, CheckCircle2, AlertCircle, Bell, Send, Copy, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, rupeesToPaise } from '../shared/money';
import { useStore } from '../context/StoreContext';
import type { SiteSettings } from '../shared/types';

export function AdminSettings() {
  const { toast, refreshBootstrap } = useStore();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [envStatus, setEnvStatus] = useState<Record<string, boolean>>({});
  const [pincodes, setPincodes] = useState<any[]>([]);
  const [pinForm, setPinForm] = useState({ pincode: '', city: '', state: '', estimated_days: 4, cod_available: true });
  const [notif, setNotif] = useState({ ntfyConfigured: false, callmebotPhone: '', callmebotConfigured: false, telegramChatId: '', telegramConfigured: false, metaConfigured: false });
  const [notifForm, setNotifForm] = useState({ ntfy_topic: '', callmebot_phone: '', callmebot_api_key: '', telegram_bot_token: '', telegram_chat_id: '' });
  const [testingAlert, setTestingAlert] = useState(false);

  const load = () =>
    Promise.all([
      api<{ settings: SiteSettings; envStatus: Record<string, boolean>; pincodes: any[] }>('/api/admin/cms/settings'),
      api<typeof notif>('/api/admin/cms/notifications'),
    ]).then(([d, n]) => {
      setSettings(d.settings);
      setEnvStatus(d.envStatus);
      setPincodes(d.pincodes);
      setNotif(n);
      setNotifForm((f) => ({
        ...f,
        callmebot_phone: f.callmebot_phone || n.callmebotPhone || '',
        telegram_chat_id: f.telegram_chat_id || n.telegramChatId || '',
      }));
    });
  useEffect(() => { load(); }, []);

  if (!settings) return <div className="h-64 rounded-2xl bg-white/70 animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-3">
        <div>
          <h3 className="font-display text-lg font-bold">Optional Integrations (Not Required to Run)</h3>
          <p className="text-xs text-[#665448] mt-0.5">
            Your store works 100% right now with direct orders, Cash on Delivery, Admin order management, and click-to-chat WhatsApp using just your phone number below. None of the secrets below are required to launch.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            ['Razorpay API', envStatus.razorpayConfigured],
            ['Razorpay Webhook', envStatus.razorpayWebhookConfigured],
            ['Turnstile Bot Guard', envStatus.turnstileConfigured],
            ['Email (Resend)', envStatus.emailConfigured],
            ['WhatsApp Cloud API', envStatus.whatsappConfigured],
          ].map(([label, ok]) => (
            <div key={String(label)} className={`rounded-xl p-3 border flex items-center gap-2 ${ok ? 'bg-[#E8F3EA] border-[#B6DBBC] text-[#275A2D]' : 'bg-[#FAF5EB] border-[#E6DAC6] text-[#665448]'}`}>
              {ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0 opacity-60" />}
              <div>
                <div className="font-semibold">{label}</div>
                <div className="text-[10px] opacity-75">{ok ? 'Configured' : 'Optional / Off'}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form
        className="bg-white rounded-2xl border border-[#E6DAC6] p-6 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/cms/settings', { method: 'PUT', body: JSON.stringify(settings) });
          toast('Global settings saved!');
          await refreshBootstrap(false);
        }}
      >
        <div className="flex justify-between items-center border-b border-[#E6DAC6] pb-3">
          <h3 className="font-display text-xl font-bold">Global Website & Business Settings</h3>
          <button type="submit" className="rounded-full bg-[#C8372D] text-white px-6 py-2 text-xs font-semibold cursor-pointer">Save Settings</button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {([
            ['businessName', 'Business Name'],
            ['legalName', 'Legal Entity Name'],
            ['phone', 'Contact Phone'],
            ['whatsapp', 'WhatsApp Number (click-to-chat, no API needed)'],
            ['email', 'Support Email'],
            ['businessHours', 'Business Hours'],
            ['address', 'Business Address'],
            ['city', 'City'],
            ['state', 'State'],
            ['pincode', 'PIN Code'],
            ['gstNumber', 'GSTIN (Verified)'],
            ['fssaiNumber', 'FSSAI Licence (Verified)'],
          ] as Array<[keyof SiteSettings, string]>).map(([key, label]) => (
            <label key={key} className="font-semibold">{label}
              <input value={String(settings[key] ?? '')} onChange={(e) => setSettings({ ...settings, [key]: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
            </label>
          ))}
          <label className="font-semibold">Standard Shipping (₹)
            <input type="number" value={Math.round(settings.defaultShippingFeePaise / 100)} onChange={(e) => setSettings({ ...settings, defaultShippingFeePaise: rupeesToPaise(e.target.value) })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
          </label>
          <label className="font-semibold">Free Shipping Above (₹)
            <input type="number" value={Math.round(settings.freeShippingThresholdPaise / 100)} onChange={(e) => setSettings({ ...settings, freeShippingThresholdPaise: rupeesToPaise(e.target.value) })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
          </label>
          <label className="font-semibold">Minimum Order (₹)
            <input type="number" value={Math.round(settings.minOrderPaise / 100)} onChange={(e) => setSettings({ ...settings, minOrderPaise: rupeesToPaise(e.target.value) })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] px-3 py-2 text-sm font-normal" />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 text-xs font-semibold">
          {([
            ['codEnabled', 'Cash on Delivery'],
            ['guestCheckoutEnabled', 'Guest Checkout'],
            ['registrationEnabled', 'Customer Registration'],
            ['demoDisclaimerEnabled', 'Show Demo Disclaimer Banner'],
            ['maintenanceMode', 'Maintenance Mode'],
          ] as Array<[keyof SiteSettings, string]>).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} className="accent-[#C8372D] h-4 w-4" />
              {label}
            </label>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-[#E6DAC6] text-xs">
          <label className="font-semibold">Privacy Policy<textarea rows={3} value={settings.policyPrivacy} onChange={(e) => setSettings({ ...settings, policyPrivacy: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] p-2.5 text-xs font-normal" /></label>
          <label className="font-semibold">Terms & Conditions<textarea rows={3} value={settings.policyTerms} onChange={(e) => setSettings({ ...settings, policyTerms: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] p-2.5 text-xs font-normal" /></label>
          <label className="font-semibold">Shipping Policy<textarea rows={3} value={settings.policyShipping} onChange={(e) => setSettings({ ...settings, policyShipping: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] p-2.5 text-xs font-normal" /></label>
          <label className="font-semibold">Refund & Cancellation Policy<textarea rows={3} value={settings.policyRefund} onChange={(e) => setSettings({ ...settings, policyRefund: e.target.value })} className="mt-1 w-full rounded-xl border border-[#E6DAC6] bg-[#FAF5EB] p-2.5 text-xs font-normal" /></label>
        </div>
      </form>

      {/* Free Automatic Order Alerts */}
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6DAC6] pb-3">
          <div>
            <h3 className="font-display text-xl font-bold flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#25D366]" /> Free Automatic Order Alerts (ntfy, Telegram & WhatsApp)
            </h3>
            <p className="text-xs text-[#665448] mt-1">
              Get an instant phone alert the second any customer places an order — <strong>₹0 cost</strong>. You can enable one or all three channels together.
            </p>
          </div>
          <button
            type="button"
            disabled={testingAlert}
            onClick={async () => {
              setTestingAlert(true);
              try {
                const res = await api<{ results: Array<{ channel: string; ok: boolean; detail?: string }> }>('/api/admin/cms/notifications/test', { method: 'POST' });
                const summary = res.results.map((r) => `${r.channel}: ${r.ok ? 'SENT ✓' : r.detail}`).join(' | ');
                toast(summary, res.results.every((r) => r.ok) ? 'success' : 'info');
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Test failed', 'error');
              } finally {
                setTestingAlert(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#241A15] text-white px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> {testingAlert ? 'Sending…' : 'Send Test Alert'}
          </button>
        </div>

        <form
          className="grid md:grid-cols-3 gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await api<any>('/api/admin/cms/notifications', { method: 'PUT', body: JSON.stringify(notifForm) });
              setNotif((prev) => ({ ...prev, ...res }));
              setNotifForm((f) => ({ ...f, ntfy_topic: '', callmebot_api_key: '', telegram_bot_token: '' }));
              toast('Alert settings saved securely! Click Send Test Alert to verify.');
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Failed to save', 'error');
            }
          }}
        >
          {/* Option 1: Free Phone Push via ntfy */}
          <div className="rounded-2xl bg-[#FFF8EB] border border-[#F0D5A0] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-[#7A4B00]">Option 1: ntfy Push (Easiest, 30s)</strong>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${notif.ntfyConfigured ? 'bg-[#D98A00] text-white' : 'bg-white text-[#665448]'}`}>
                {notif.ntfyConfigured ? 'Active' : 'Not set'}
              </span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[#7A4B00] leading-relaxed">
              <li>Install free <strong>ntfy</strong> app (Play Store / App Store) — no signup needed.</li>
              <li>Click <strong>Generate</strong> below, copy the secret topic, and tap <strong>+</strong> in the ntfy app to subscribe to it.</li>
              <li>Click <strong>Save Alert Settings Securely</strong> → <strong>Send Test Alert</strong>.</li>
            </ol>
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder={notif.ntfyConfigured ? 'Topic saved (leave blank to keep)' : 'e.g. ekta-orders-x9k2p4'}
                value={notifForm.ntfy_topic}
                onChange={(e) => setNotifForm({ ...notifForm, ntfy_topic: e.target.value })}
                className="flex-1 min-w-0 rounded-xl border border-[#F0D5A0] bg-white px-3 py-2 text-xs font-mono"
              />
              {notifForm.ntfy_topic && (
                <button
                  type="button"
                  title="Copy topic"
                  onClick={() => {
                    navigator.clipboard?.writeText(notifForm.ntfy_topic);
                    toast('Topic copied! Paste it into the ntfy app.');
                  }}
                  className="shrink-0 rounded-xl border border-[#F0D5A0] bg-white px-2.5 text-[#7A4B00] hover:bg-[#FDF0D5] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
                setNotifForm((f) => ({ ...f, ntfy_topic: `ekta-orders-${rand}` }));
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7A4B00] text-white px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" /> Generate Private Topic
            </button>
            <p className="text-[10px] text-[#8C6220] leading-snug">
              Keep this topic private — anyone who knows it can subscribe to it on ntfy.sh. Tapping an alert opens <code>/admin</code> directly.
            </p>
          </div>

          {/* Option 2: Official Free Telegram Bot */}
          <div className="rounded-2xl bg-[#F4F8FC] border border-[#CFE0F0] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-[#1E4F78]">Option 2: Telegram Bot (Official)</strong>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${notif.telegramConfigured ? 'bg-[#0088CC] text-white' : 'bg-white text-[#665448]'}`}>
                {notif.telegramConfigured ? 'Active' : 'Not set'}
              </span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[#1E4F78] leading-relaxed">
              <li>Message <code>@BotFather</code> on Telegram → <code>/newbot</code> → copy Bot Token.</li>
              <li>Open your new bot, tap Start, then get your Chat ID via <code>@userinfobot</code>.</li>
              <li>Paste both below for instant, 100% free & official order alerts forever.</li>
            </ol>
            <input
              type="password"
              placeholder={notif.telegramConfigured ? 'Bot Token saved (leave blank to keep)' : 'Paste Telegram Bot Token'}
              value={notifForm.telegram_bot_token}
              onChange={(e) => setNotifForm({ ...notifForm, telegram_bot_token: e.target.value })}
              className="w-full rounded-xl border border-[#CFE0F0] bg-white px-3 py-2 text-xs"
            />
            <input
              placeholder="Paste Telegram Chat ID (e.g. 123456789)"
              value={notifForm.telegram_chat_id}
              onChange={(e) => setNotifForm({ ...notifForm, telegram_chat_id: e.target.value })}
              className="w-full rounded-xl border border-[#CFE0F0] bg-white px-3 py-2 text-xs"
            />
          </div>

          {/* Option 3: CallMeBot Free WhatsApp */}
          <div className="rounded-2xl bg-[#F4FAF5] border border-[#CBE6D0] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-[#1E5B2D]">Option 3: WhatsApp (CallMeBot)</strong>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0 ${notif.callmebotConfigured ? 'bg-[#25D366] text-white' : 'bg-white text-[#665448]'}`}>
                {notif.callmebotConfigured ? 'Active' : 'Not set'}
              </span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[#2F5D3A] leading-relaxed">
              <li>Visit <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noreferrer" className="underline font-semibold">callmebot.com</a> to see their active WhatsApp bot number.</li>
              <li>Send <code>I allow callmebot to send me messages</code> to that number from <strong>+91 {notif.callmebotPhone?.replace(/^91/, '') || '7387097317'}</strong>.</li>
              <li>Paste the free API key it replies with below and click Save.</li>
            </ol>
            <input
              placeholder="Your WhatsApp No (e.g. 917387097317)"
              value={notifForm.callmebot_phone}
              onChange={(e) => setNotifForm({ ...notifForm, callmebot_phone: e.target.value })}
              className="w-full rounded-xl border border-[#CBE6D0] bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              placeholder={notif.callmebotConfigured ? 'API Key saved (leave blank to keep)' : 'Paste CallMeBot API Key'}
              value={notifForm.callmebot_api_key}
              onChange={(e) => setNotifForm({ ...notifForm, callmebot_api_key: e.target.value })}
              className="w-full rounded-xl border border-[#CBE6D0] bg-white px-3 py-2 text-xs"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="rounded-full bg-[#C8372D] text-white px-6 py-2.5 text-xs font-semibold cursor-pointer">
              Save Alert Settings Securely
            </button>
          </div>
        </form>
      </div>

      {/* PIN codes */}
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-6 space-y-4">
        <h3 className="font-display text-xl font-bold">Serviceable PIN Codes</h3>
        <form className="grid sm:grid-cols-5 gap-2" onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/cms/pincodes', { method: 'POST', body: JSON.stringify(pinForm) });
          toast('PIN code saved'); setPinForm({ pincode: '', city: '', state: '', estimated_days: 4, cod_available: true }); load();
        }}>
          <input required placeholder="6-digit PIN" value={pinForm.pincode} onChange={(e) => setPinForm({ ...pinForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input placeholder="City" value={pinForm.city} onChange={(e) => setPinForm({ ...pinForm, city: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input placeholder="State" value={pinForm.state} onChange={(e) => setPinForm({ ...pinForm, state: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input type="number" placeholder="ETA Days" value={pinForm.estimated_days} onChange={(e) => setPinForm({ ...pinForm, estimated_days: Number(e.target.value) })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#241A15] text-white px-4 py-2 text-xs font-semibold cursor-pointer">Add / Update</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {pincodes.map((p) => (
            <span key={p.pincode} className="inline-flex items-center gap-2 rounded-full bg-[#FAF5EB] border border-[#E6DAC6] px-3 py-1 text-xs">
              <strong className="font-mono-num">{p.pincode}</strong> {p.city} ({p.estimated_days}d)
              <button onClick={async () => { await api(`/api/admin/cms/pincodes/${p.pincode}`, { method: 'DELETE' }); load(); }} className="text-[#C8372D] cursor-pointer">×</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminMarketing() {
  const { toast } = useStore();
  const [data, setData] = useState<{ coupons: any[]; promotions: any[]; subscribers: any[]; abandonedCarts: any[] }>({ coupons: [], promotions: [], subscribers: [], abandonedCarts: [] });
  const [cForm, setCForm] = useState({ code: '', title: '', discount_type: 'percentage', discount_value: 1000, min_order_paise: 19900 });
  const load = () => api<any>('/api/admin/marketing').then(setData);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-4">
        <h3 className="font-display text-xl font-bold">Coupons</h3>
        <form className="grid sm:grid-cols-5 gap-2" onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(cForm) });
          toast('Coupon created'); setCForm({ ...cForm, code: '', title: '' }); load();
        }}>
          <input required placeholder="CODE" value={cForm.code} onChange={(e) => setCForm({ ...cForm, code: e.target.value.toUpperCase() })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input required placeholder="Title" value={cForm.title} onChange={(e) => setCForm({ ...cForm, title: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <select value={cForm.discount_type} onChange={(e) => setCForm({ ...cForm, discount_type: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm">
            <option value="percentage">% Off (bps: 1000 = 10%)</option><option value="fixed">Fixed (paise)</option><option value="free_shipping">Free Shipping</option>
          </select>
          <input type="number" placeholder="Value" value={cForm.discount_value} onChange={(e) => setCForm({ ...cForm, discount_value: Number(e.target.value) })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#C8372D] text-white px-4 py-2 text-xs font-semibold cursor-pointer">+ Add Coupon</button>
        </form>
        <div className="divide-y divide-[#F0E6D7] text-sm">
          {data.coupons.map((c) => (
            <div key={c.id} className="py-2.5 flex justify-between items-center gap-2">
              <div><strong className="font-mono-num">{c.code}</strong> — {c.title} <span className="text-xs text-[#665448]">(used {c.used_count}×)</span></div>
              <div className="flex gap-2">
                <button onClick={async () => { await api(`/api/admin/coupons/${c.id}`, { method: 'PATCH', body: JSON.stringify({ is_active: !c.is_active }) }); load(); }} className="text-xs px-2.5 py-1 border rounded-lg cursor-pointer">{c.is_active ? 'Disable' : 'Enable'}</button>
                <button onClick={async () => { await api(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }); load(); }} className="text-[#C8372D] p-1 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display text-lg font-bold mb-3">Newsletter Subscribers ({data.subscribers.length})</h3>
          <div className="max-h-60 overflow-y-auto divide-y divide-[#F0E6D7] text-xs">
            {data.subscribers.length === 0 ? <p className="text-[#665448]">No subscribers yet.</p> : data.subscribers.map((s) => (
              <div key={s.id} className="py-2 flex justify-between"><span>{s.email}</span><span className="text-[#665448]">{s.source}</span></div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
          <h3 className="font-display text-lg font-bold mb-3">Abandoned Carts ({data.abandonedCarts.length})</h3>
          <div className="max-h-60 overflow-y-auto divide-y divide-[#F0E6D7] text-xs">
            {data.abandonedCarts.length === 0 ? <p className="text-[#665448]">No abandoned carts right now.</p> : data.abandonedCarts.map((ac) => (
              <div key={ac.id} className="py-2 flex justify-between"><span>{ac.customer_email || 'Guest Cart'} ({ac.item_count} items)</span><strong className="font-mono-num">{formatINR(ac.estimated_paise || 0)}</strong></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminEnquiries() {
  const { toast } = useStore();
  const [data, setData] = useState<{ b2b: any[]; contact: any[] }>({ b2b: [], contact: [] });
  const load = () => api<any>('/api/admin/enquiries').then(setData);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-3">
        <h3 className="font-display text-xl font-bold">Bulk & Distributor Enquiries ({data.b2b.length})</h3>
        {data.b2b.length === 0 ? <p className="text-sm text-[#665448]">No B2B enquiries yet.</p> : data.b2b.map((e) => (
          <div key={e.id} className="p-4 rounded-xl bg-[#FAF5EB] border border-[#E6DAC6] flex flex-wrap justify-between gap-3">
            <div className="text-sm space-y-0.5">
              <div className="font-bold">{e.business_name} <span className="text-[10px] uppercase bg-white px-2 py-0.5 rounded ml-1">{e.enquiry_type}</span></div>
              <div className="text-xs text-[#665448]">{e.contact_person} • {e.phone} • {e.email} • {e.location}</div>
              {e.required_products && <div className="text-xs">Products: {e.required_products} ({e.estimated_quantity})</div>}
            </div>
            <select value={e.status} onChange={async (ev) => {
              await api(`/api/admin/enquiries/b2b/${e.id}`, { method: 'PATCH', body: JSON.stringify({ status: ev.target.value }) });
              toast('Status updated'); load();
            }} className="rounded-xl border border-[#E6DAC6] bg-white px-3 py-1.5 text-xs font-semibold h-fit">
              {['new', 'contacted', 'in_discussion', 'quotation_sent', 'converted', 'closed'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-3">
        <h3 className="font-display text-xl font-bold">Contact Messages ({data.contact.length})</h3>
        {data.contact.length === 0 ? <p className="text-sm text-[#665448]">No contact messages yet.</p> : data.contact.map((m) => (
          <div key={m.id} className="p-4 rounded-xl bg-[#FAF5EB] border border-[#E6DAC6] flex flex-wrap justify-between gap-3">
            <div className="text-sm space-y-0.5 max-w-2xl">
              <div className="font-bold">{m.subject}</div>
              <div className="text-xs text-[#665448]">{m.name} • {m.email} {m.phone ? `• ${m.phone}` : ''}</div>
              <p className="text-xs mt-1">{m.message}</p>
            </div>
            <select value={m.status} onChange={async (ev) => {
              await api(`/api/admin/enquiries/contact/${m.id}`, { method: 'PATCH', body: JSON.stringify({ status: ev.target.value }) });
              toast('Status updated'); load();
            }} className="rounded-xl border border-[#E6DAC6] bg-white px-3 py-1.5 text-xs font-semibold h-fit">
              {['new', 'in_progress', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminRecipesAndMoods() {
  const { toast, refreshBootstrap } = useStore();
  const [recipes, setRecipes] = useState<any[]>([]);
  const [moods, setMoods] = useState<any[]>([]);
  const [rForm, setRForm] = useState({ title: '', short_description: '', image_url: '/images/recipe-white-sauce.jpg', prep_time_minutes: 10, cook_time_minutes: 15, difficulty: 'Easy', servings: 2, cuisine_tag: 'Italian Fusion' });
  const load = () => {
    api<{ recipes: any[] }>('/api/admin/cms/recipes').then((d) => setRecipes(d.recipes));
    api<{ moods: any[] }>('/api/admin/cms/moods').then((d) => setMoods(d.moods));
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-4">
        <h3 className="font-display text-xl font-bold">Recipes ({recipes.length})</h3>
        <form className="grid sm:grid-cols-4 gap-2" onSubmit={async (e) => {
          e.preventDefault();
          await api('/api/admin/cms/recipes', { method: 'POST', body: JSON.stringify(rForm) });
          toast('Recipe added'); setRForm({ ...rForm, title: '', short_description: '' }); load();
        }}>
          <input required placeholder="Recipe Title" value={rForm.title} onChange={(e) => setRForm({ ...rForm, title: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input placeholder="Short description" value={rForm.short_description} onChange={(e) => setRForm({ ...rForm, short_description: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input placeholder="Image URL" value={rForm.image_url} onChange={(e) => setRForm({ ...rForm, image_url: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <button className="rounded-full bg-[#C8372D] text-white px-4 py-2 text-xs font-semibold cursor-pointer">+ Add Recipe</button>
        </form>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recipes.map((r) => (
            <div key={r.id} className="rounded-xl bg-[#FAF5EB] border border-[#E6DAC6] p-3 flex items-center gap-3">
              <img src={r.image_url} alt={r.title} className="h-14 w-14 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm truncate">{r.title}</div>
                <div className="text-[11px] text-[#665448]">{r.prep_time_minutes + r.cook_time_minutes}m • {r.difficulty}</div>
              </div>
              <button onClick={async () => { await api(`/api/admin/cms/recipes/${r.id}`, { method: 'DELETE' }); load(); }} className="text-[#C8372D] p-1 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-3">
        <h3 className="font-display text-xl font-bold">Pasta Moods ({moods.length})</h3>
        <div className="flex flex-wrap gap-2">
          {moods.map((m) => (
            <div key={m.id} className="rounded-full bg-[#FAF5EB] border border-[#E6DAC6] px-4 py-2 text-xs font-semibold flex items-center gap-2">
              <span>{m.emoji} {m.name}</span>
              <span className="text-[#665448]">({m.products?.length || 0}p / {m.recipes?.length || 0}r)</span>
              <button onClick={async () => { await api(`/api/admin/cms/moods/${m.id}`, { method: 'DELETE' }); load(); refreshBootstrap(); }} className="text-[#C8372D] cursor-pointer">×</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminStaffLogs() {
  const { toast } = useStore();
  const [data, setData] = useState<{ admins: any[]; roles: any[]; logs: any[] }>({ admins: [], roles: [], logs: [] });
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role_id: 2 });
  const load = () => api<any>('/api/admin/staff').then(setData);
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5 space-y-4">
        <h3 className="font-display text-xl font-bold">Admin Users & RBAC Roles</h3>
        <form className="grid sm:grid-cols-5 gap-2" onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api('/api/admin/staff', { method: 'POST', body: JSON.stringify(form) });
            toast('Staff account created'); setForm({ full_name: '', email: '', password: '', role_id: 2 }); load();
          } catch (err) { toast(err instanceof Error ? err.message : 'Error', 'error'); }
        }}>
          <input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <input required type="password" minLength={10} placeholder="Password (10+ chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm" />
          <select value={form.role_id} onChange={(e) => setForm({ ...form, role_id: Number(e.target.value) })} className="rounded-xl border border-[#E6DAC6] px-3 py-2 text-sm">
            {data.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button className="rounded-full bg-[#C8372D] text-white px-4 py-2 text-xs font-semibold cursor-pointer">+ Add Staff</button>
        </form>
        <div className="divide-y divide-[#F0E6D7] text-sm">
          {data.admins.map((a) => (
            <div key={a.id} className="py-2.5 flex justify-between items-center">
              <div><strong>{a.full_name}</strong> ({a.email}) — <span className="text-xs font-semibold text-[#4A6B3C]">{a.role_name}</span></div>
              <span className="text-xs text-[#665448]">{a.is_active ? 'Active' : 'Disabled'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6DAC6] p-5">
        <h3 className="font-display text-lg font-bold mb-3">Audit Logs</h3>
        <div className="max-h-72 overflow-y-auto divide-y divide-[#F0E6D7] text-xs">
          {data.logs.map((l) => (
            <div key={l.id} className="py-2 flex flex-wrap justify-between gap-2">
              <span><strong>{l.action}</strong> — {l.summary} ({l.admin_email || 'system'})</span>
              <span className="text-[#665448] font-mono-num">{l.created_at}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
