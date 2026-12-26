import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { PageSection, Product, RecipeSummary } from '../shared/types';
import { CmsSectionRenderer } from '../components/CmsSectionRenderer';

export function AboutPage() {
  const { settings } = useStore();
  useEffect(() => { document.title = `About Us | ${settings.businessName}`; }, [settings.businessName]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-primary)]">Our Story</p>
          <h1 className="font-display text-4xl sm:text-6xl font-bold mt-2 leading-tight">Every Shape. Every Taste. Every Moment.</h1>
          <p className="mt-4 text-[var(--ekta-muted)] leading-relaxed">
            Ekta Food Products was created with a simple belief: pasta should feel equally at home in a classic Italian basil sauce, a sizzling Indian masala kadhai, a kid's lunchbox, or a joyful Sunday family dinner.
          </p>
          <p className="mt-3 text-sm text-[var(--ekta-muted)] bg-[#FDF5E3] border border-[#E6C993] rounded-2xl p-4">
            <strong>Admin note:</strong> Update this brand story with your verified company history, milestones, and manufacturing location inside the Admin CMS.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/shop" className="btn-brand px-6 py-3 text-sm font-semibold">Explore Our Pasta</Link>
            <Link to="/quality" className="btn-outline-brand px-6 py-3 text-sm font-semibold">Our Quality</Link>
          </div>
        </div>
        <div className="aspect-[4/3] rounded-[2rem] overflow-hidden border border-[var(--ekta-border)] shadow-xl">
          <img src="/images/hero-family-pasta.jpg" alt="Ekta Food Products kitchen table" className="w-full h-full object-cover" />
        </div>
      </div>
    </div>
  );
}

export function QualityPage() {
  const { settings } = useStore();
  useEffect(() => { document.title = `Our Quality | ${settings.businessName}`; }, [settings.businessName]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <ShieldCheck className="h-10 w-10 text-[var(--ekta-secondary)] mx-auto mb-3" />
        <h1 className="font-display text-4xl sm:text-5xl font-bold">Our Quality Commitment</h1>
        <p className="text-[var(--ekta-muted)] mt-3">
          We publish only verified food labelling, ingredients, storage, and compliance information provided by the business owner.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <div className="surface-card p-6">
          <Sparkles className="h-5 w-5 text-[var(--ekta-primary)] mb-2" />
          <h2 className="font-display text-2xl font-bold">Transparent Labelling</h2>
          <p className="text-sm text-[var(--ekta-muted)] mt-2">Every product page supports editable ingredients, allergen declarations, cooking instructions, shelf life, and nutrition facts.</p>
        </div>
        <div className="surface-card p-6">
          <CheckCircle2 className="h-5 w-5 text-[var(--ekta-secondary)] mb-2" />
          <h2 className="font-display text-2xl font-bold">Compliance Details</h2>
          <p className="text-sm text-[var(--ekta-muted)] mt-2">
            {settings.fssaiNumber ? `FSSAI Licence: ${settings.fssaiNumber}` : 'Add your verified FSSAI number in Admin → Settings before launch.'}
            <br />
            {settings.gstNumber ? `GSTIN: ${settings.gstNumber}` : 'Add your verified GSTIN in Admin → Settings.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings, toast } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = `Contact Us | ${settings.businessName}`; }, [settings.businessName]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-primary)]">Get in Touch</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold">We'd Love to Hear From You</h1>
          <p className="text-sm text-[var(--ekta-muted)] leading-relaxed">Questions about orders, recipes, bulk supply, or feedback? Reach out anytime.</p>
          <div className="surface-card p-6 space-y-4 text-sm">
            <div className="flex gap-3"><MapPin className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" /><div><div className="font-semibold">Address</div><div className="text-[var(--ekta-muted)]">{settings.address}, {settings.city}, {settings.state} {settings.pincode}</div></div></div>
            <div className="flex gap-3"><Phone className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" /><div><div className="font-semibold">Phone</div><div className="text-[var(--ekta-muted)]">{settings.phone}</div></div></div>
            <div className="flex gap-3"><Mail className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" /><div><div className="font-semibold">Email</div><div className="text-[var(--ekta-muted)]">{settings.email}</div></div></div>
            <div className="flex gap-3"><Clock className="h-5 w-5 text-[var(--ekta-primary)] shrink-0" /><div><div className="font-semibold">Hours</div><div className="text-[var(--ekta-muted)]">{settings.businessHours}</div></div></div>
          </div>
        </div>
        <form
          className="lg:col-span-7 surface-card p-6 sm:p-8 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const res = await api<{ message: string }>('/api/enquiries/contact', { method: 'POST', body: JSON.stringify(form) });
              toast(res.message);
              setForm({ name: '', email: '', phone: '', subject: '', message: '' });
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Unable to send message', 'error');
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 className="font-display text-2xl font-bold">Send a Message</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input required placeholder="Your Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <input placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required placeholder="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          </div>
          <textarea required rows={5} placeholder="How can we help you? *" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <button disabled={busy} className="btn-brand px-8 py-3.5 text-sm font-semibold cursor-pointer">{busy ? 'Sending…' : 'Send Message'}</button>
        </form>
      </div>
    </div>
  );
}

export function B2bEnquiryPage({ type }: { type: 'bulk' | 'distributor' }) {
  const { toast } = useStore();
  const [form, setForm] = useState({
    enquiry_type: type,
    business_name: '',
    contact_person: '',
    phone: '',
    email: '',
    business_type: type === 'distributor' ? 'Distributor' : 'Restaurant / Cafe',
    location: '',
    required_products: '',
    estimated_quantity: '',
    requirements: '',
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setForm((f) => ({ ...f, enquiry_type: type }));
    setDone(false);
    document.title = type === 'distributor' ? 'Become a Distributor | Ekta Food Products' : 'Bulk Orders | Ekta Food Products';
  }, [type]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ekta-secondary)]">
          {type === 'distributor' ? 'Partnership Program' : 'Wholesale & Bulk'}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold mt-2">
          {type === 'distributor' ? 'Become a Distributor' : 'Bulk Order Enquiries'}
        </h1>
        <p className="text-sm text-[var(--ekta-muted)] mt-3">
          Serving retailers, wholesalers, restaurants, caterers, and regional distributors across India.
        </p>
      </div>

      {done ? (
        <div className="surface-card p-10 text-center">
          <CheckCircle2 className="h-12 w-12 text-[var(--ekta-secondary)] mx-auto mb-3" />
          <h2 className="font-display text-3xl font-bold">Enquiry Submitted!</h2>
          <p className="text-sm text-[var(--ekta-muted)] mt-2">Our team has received your business enquiry and will get in touch shortly.</p>
          <button onClick={() => setDone(false)} className="btn-outline-brand mt-6 px-6 py-2.5 text-sm font-semibold cursor-pointer">Submit Another</button>
        </div>
      ) : (
        <form
          className="surface-card p-6 sm:p-8 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api('/api/enquiries/b2b', { method: 'POST', body: JSON.stringify(form) });
              setDone(true);
              toast('Enquiry submitted successfully!');
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Unable to submit enquiry', 'error');
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <input required placeholder="Business Name *" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required placeholder="Contact Person *" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required placeholder="Mobile Number *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input required type="email" placeholder="Business Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <select value={form.business_type} onChange={(e) => setForm({ ...form, business_type: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none">
              <option>Retailer / Supermarket</option>
              <option>Wholesaler</option>
              <option>Distributor</option>
              <option>Restaurant / Cafe</option>
              <option>Caterer / Hotel</option>
              <option>Institutional / Corporate</option>
            </select>
            <input required placeholder="City & State *" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input placeholder="Required Products (e.g. Penne, Fusilli, Macaroni)" value={form.required_products} onChange={(e) => setForm({ ...form, required_products: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
            <input placeholder="Estimated Monthly Quantity (kg / cases)" value={form.estimated_quantity} onChange={(e) => setForm({ ...form, estimated_quantity: e.target.value })} className="rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          </div>
          <textarea rows={4} placeholder="Additional requirements or pack-size requests..." value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className="w-full rounded-xl border border-[var(--ekta-border)] bg-[#FAF5EB] px-4 py-3 text-sm outline-none" />
          <button disabled={busy} className="btn-brand px-8 py-3.5 text-sm font-semibold cursor-pointer">{busy ? 'Submitting…' : 'Submit Enquiry'}</button>
        </form>
      )}
    </div>
  );
}

export function FaqPage() {
  const items = [
    { q: 'How do I place an order?', a: 'Browse any pasta shape, pick your preferred pack weight, add to cart, enter your delivery details and PIN code, and confirm with Cash on Delivery (or online payment once configured).' },
    { q: 'Can I order without creating an account?', a: 'Yes, guest checkout is supported whenever enabled by the administrator. Creating an account lets you save addresses and reorder in one click.' },
    { q: 'How do I track my order?', a: 'Visit Track Order and enter your order number along with the email address or last 4 digits of your phone number.' },
    { q: 'Can I cancel my order?', a: 'Orders can be cancelled before they move to the Packed or Shipped stage directly from your Account page or by contacting support.' },
    { q: 'Do you accept wholesale and distributor applications?', a: 'Yes! Visit Bulk Orders or Become a Distributor to submit your details for a custom quotation.' },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-center">Frequently Asked Questions</h1>
      <div className="space-y-3">
        {items.map((it, i) => (
          <div key={i} className="surface-card p-6">
            <h2 className="font-display text-xl font-bold">{it.q}</h2>
            <p className="text-sm text-[var(--ekta-muted)] mt-2 leading-relaxed">{it.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' | 'shipping' | 'refund' }) {
  const { settings } = useStore();
  const map = {
    privacy: { title: 'Privacy Policy', body: settings.policyPrivacy },
    terms: { title: 'Terms & Conditions', body: settings.policyTerms },
    shipping: { title: 'Shipping Policy', body: settings.policyShipping },
    refund: { title: 'Cancellation & Refund Policy', body: settings.policyRefund },
  }[kind];

  useEffect(() => { document.title = `${map.title} | ${settings.businessName}`; }, [map.title, settings.businessName]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <h1 className="font-display text-4xl font-bold mb-6">{map.title}</h1>
      <div className="surface-card p-8 text-sm sm:text-base leading-relaxed whitespace-pre-line text-[var(--ekta-muted)]">
        {map.body}
      </div>
    </div>
  );
}

export function CustomCmsPage() {
  const { slug } = useParams();
  const [sections, setSections] = useState<PageSection[]>([]);
  const [pageTitle, setPageTitle] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setNotFound(false);
    Promise.all([
      api<{ page: { title: string; seo_title: string }; sections: PageSection[] }>(`/api/pages/${slug}`),
      api<{ products: Product[] }>('/api/products?limit=12'),
      api<{ recipes: RecipeSummary[] }>('/api/recipes?limit=12'),
    ])
      .then(([pg, pr, rc]) => {
        setPageTitle(pg.page.title);
        document.title = pg.page.seo_title || `${pg.page.title} | Ekta Food Products`;
        setSections(pg.sections);
        setProducts(pr.products);
        setRecipes(rc.recipes);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound) return <NotFoundPage />;
  return (
    <div>
      {sections.map((s) => <CmsSectionRenderer key={s.section_key} section={s} products={products} recipes={recipes} />)}
      {sections.length === 0 && <div className="mx-auto max-w-4xl px-4 py-16"><h1 className="font-display text-4xl font-bold">{pageTitle}</h1></div>}
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="font-display text-7xl font-bold text-[var(--ekta-primary)]">404</div>
      <h1 className="font-display text-3xl font-bold mt-2">Oops! That pasta slipped off the fork.</h1>
      <p className="text-sm text-[var(--ekta-muted)] mt-2">The page you are looking for doesn't exist or may have moved.</p>
      <div className="mt-7 flex justify-center gap-3">
        <Link to="/" className="btn-brand px-6 py-3 text-sm font-semibold">Go Home</Link>
        <Link to="/shop" className="btn-outline-brand px-6 py-3 text-sm font-semibold">Browse Pasta</Link>
      </div>
    </div>
  );
}
