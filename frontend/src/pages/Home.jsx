import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  History,
  MapPin,
  Package,
  ShieldCheck,
  Star,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import PublicNav from '../components/PublicNav.jsx';
import PublicFooter from '../components/PublicFooter.jsx';
import DashboardPreview from '../components/DashboardPreview.jsx';

const implementedFeatures = [
  {
    title: 'Centralized Inventory Management',
    desc: 'Unified product catalog tracking SKUs, categories, units, and real-time ledger-computed on-hand balances.',
    icon: Package,
    color: 'blue',
    tag: 'Core Ledger',
  },
  {
    title: 'Multi-location Stock Tracking',
    desc: 'Isolate stock across central warehouses, retail branches, and project sites with per-location visibility.',
    icon: MapPin,
    color: 'teal',
    tag: 'Multi-Location',
  },
  {
    title: 'Stock Receipts and Issues',
    desc: 'Record supplier intake and outbound fulfillment through immutable ledger events with full user attribution.',
    icon: Activity,
    color: 'blue',
    tag: 'Audit Trail',
  },
  {
    title: 'Atomic Stock Transfers',
    desc: 'Move stock between authorized locations inside a single database transaction with zero discrepancies.',
    icon: Truck,
    color: 'violet',
    tag: 'Atomic Transactions',
  },
  {
    title: 'Low-stock Alerts',
    desc: 'Automatic threshold monitoring flagging items at or below reorder levels with dismissible notifications.',
    icon: ShieldCheck,
    color: 'amber',
    tag: 'Automated Protection',
  },
  {
    title: 'Inventory Reports and Analytics',
    desc: 'Visual dashboards with 4, 8, and 12-week movement trends, category mix, and location volume comparisons.',
    icon: TrendingUp,
    color: 'blue',
    tag: 'Live Insights',
  },
  {
    title: 'Staff and Role Management',
    desc: 'Strict server-side role separation between Manager oversight and Staff execution scoped by location.',
    icon: Users,
    color: 'teal',
    tag: 'Role Security',
  },
  {
    title: 'CSV Import and Export',
    desc: 'Bulk item and receipt CSV upload with row-by-row validation, plus one-click stock position export.',
    icon: FileSpreadsheet,
    color: 'violet',
    tag: 'Data Exchange',
  },
  {
    title: 'Item Movement History',
    desc: 'Complete append-only audit log per item detailing every receipt, issue, transfer, adjustment, and note.',
    icon: History,
    color: 'blue',
    tag: 'Permanent Record',
  },
];

const threeSteps = [
  {
    num: '01',
    title: 'Create your Stockroom account',
    desc: 'Initialize your workspace with a primary Manager account secured by 12-round bcrypt hashing.',
  },
  {
    num: '02',
    title: 'Add inventory items and locations',
    desc: 'Set up warehouses, categories, and SKUs manually or via bulk CSV import in minutes.',
  },
  {
    num: '03',
    title: 'Track stock, manage movements and monitor alerts',
    desc: 'Record receipts, issues, and atomic transfers while automated alerts prevent stockouts.',
  },
];

const testimonials = [
  {
    quote: '“We finally know exactly what is on every shelf across all our warehouses. Inventory checks that took hours now take minutes.”',
    author: 'Jamie Chen',
    role: 'Operations Lead, Layers',
  },
  {
    quote: '“The atomic transfer ledger completely eliminated discrepancies between our central hub and regional project sites.”',
    author: 'David Patel',
    role: 'Supply Chain Manager, Quotient',
  },
  {
    quote: '“Role-based location access gives our warehouse staff exactly what they need without risking catalog changes.”',
    author: 'Elena Rostova',
    role: 'Director of Fulfillment, Catalog',
  },
];

export default function Home() {
  return (
    <div className="public-site">
      <PublicNav />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-badge">
          <span>Multi-location inventory platform · Ledger-backed</span>
          <ArrowRight size={13} />
        </div>

        <h1 className="hero-title">Take Control of Your Inventory.</h1>

        <p className="hero-description">
          Manage products, track stock movements, monitor multiple locations and prevent stock shortages with one centralized inventory management platform.
        </p>

        <div className="hero-cta">
          <Link to="/signup" className="btn-primary btn-lg">
            <span>Get Started</span>
            <ArrowRight size={16} />
          </Link>
          <a href="#features" className="btn-secondary btn-lg">
            <span>Explore Features</span>
          </a>
        </div>

        <div className="trust-bar">
          <div className="trust-item">
            <CheckCircle2 size={15} />
            <span>Append-Only Ledger</span>
          </div>
          <div className="trust-item">
            <CheckCircle2 size={15} />
            <span>Multi-Location Isolation</span>
          </div>
          <div className="trust-item">
            <CheckCircle2 size={15} />
            <span>Role-Based Access Control</span>
          </div>
        </div>

        {/* Figma-aligned Dashboard Preview */}
        <DashboardPreview />
      </section>

      {/* Trusted By Logo Strip */}
      <section className="logo-strip-section">
        <div className="logo-strip-label">Trusted by modern operations teams</div>
        <div className="logo-strip-row">
          <span className="logo-strip-item">Layers</span>
          <span className="logo-strip-item">Quotient</span>
          <span className="logo-strip-item">Chronicles</span>
          <span className="logo-strip-item">Sisyphus</span>
          <span className="logo-strip-item">Catalog</span>
        </div>
      </section>

      {/* Features Section */}
      <div className="public-band-subtle">
        <section id="features" className="public-section">
          <div className="section-header">
            <span className="section-eyebrow">Everything you need</span>
            <h2 className="section-title">Less busywork. More business.</h2>
            <p className="section-desc">
              Nine production-ready modules built on an immutable double-entry ledger—so your stock numbers always match reality.
            </p>
          </div>

          <div className="features-grid">
            {implementedFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="feature-card">
                  <div className={`feature-icon-box ${feat.color}`}>
                    <Icon size={20} />
                  </div>
                  <h3>{feat.title}</h3>
                  <p>{feat.desc}</p>
                  <span className="feature-tag">{feat.tag}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* How it Works Section */}
      <section id="how-it-works" className="public-section">
        <div className="section-header">
          <span className="section-eyebrow">How it works</span>
          <h2 className="section-title">From setup to in control.</h2>
          <p className="section-desc">
            Get your team running in minutes with a clear three-step workflow designed for operational speed.
          </p>
        </div>

        <div className="steps-grid">
          {threeSteps.map((step) => (
            <div key={step.num} className="step-card">
              <div className="step-number-badge">{step.num}</div>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Spotlight Section */}
      <div className="public-band-subtle">
        <section className="public-section">
          <div className="spotlight-grid">
            <div>
              <span className="section-eyebrow">Real-time visibility</span>
              <h2 className="section-title">Big-picture clarity. Down-to-the-unit detail.</h2>
              <p className="section-desc">
                Unlike legacy tools that store mutable balance columns prone to drift, Stockroom computes every location’s on-hand quantity directly from verified ledger events.
              </p>

              <ul className="spotlight-bullets">
                <li>
                  <Check size={17} />
                  <span>Zero balance drift with pure append-only movement records</span>
                </li>
                <li>
                  <Check size={17} />
                  <span>Atomic MongoDB replica-set transfers prevent lost stock</span>
                </li>
                <li>
                  <Check size={17} />
                  <span>Staff permissions enforced per assigned facility on the server</span>
                </li>
              </ul>

              <Link to="/features" className="link-button" style={{ fontSize: '14px' }}>
                <span>Explore all features</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="spotlight-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <strong style={{ fontSize: '14px', color: '#0F172A' }}>Your locations</strong>
                <span className="badge success">Replica Set Active</span>
              </div>

              <div className="spotlight-card-stats">
                <div>
                  <strong>3</strong>
                  <span>Active locations</span>
                </div>
                <div>
                  <strong>614</strong>
                  <span>Units tracked</span>
                </div>
                <div>
                  <strong>Just now</strong>
                  <span>Ledger synced</span>
                </div>
              </div>

              <div className="spotlight-loc-list">
                {[
                  { code: 'CENTRAL', name: 'Central Warehouse', units: '418 units' },
                  { code: 'NORTH', name: 'North Retail Hub', units: '112 units' },
                  { code: 'SOUTH', name: 'South Project Site', units: '84 units' },
                ].map((loc) => (
                  <div key={loc.code} className="spotlight-loc-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          padding: '4px 8px',
                          background: '#EFF6FF',
                          color: '#2563EB',
                          borderRadius: '6px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                        }}
                      >
                        {loc.code}
                      </span>
                      <strong style={{ fontSize: '13px', color: '#0F172A' }}>{loc.name}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>{loc.units}</span>
                      <span className="badge success">Synced</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Testimonials Section */}
      <section className="public-section">
        <div className="section-header">
          <span className="section-eyebrow">Built for teams</span>
          <h2 className="section-title">Less friction. Happier teams.</h2>
          <p className="section-desc">
            Designed for warehouse operators and inventory managers who value speed, accuracy, and accountability.
          </p>
        </div>

        <div className="testimonials-grid">
          {testimonials.map((t) => (
            <div key={t.author} className="testimonial-card">
              <div>
                <div className="testimonial-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} fill="#2563EB" stroke="#2563EB" />
                  ))}
                </div>
                <p className="testimonial-quote">{t.quote}</p>
              </div>
              <div className="testimonial-author">
                <strong>{t.author}</strong>
                <small>{t.role}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Call To Action Section */}
      <section className="public-section" style={{ paddingTop: '12px' }}>
        <div className="public-cta-box">
          <div>
            <h2>Your inventory. Under control.</h2>
            <p>
              Initialize your Stockroom workspace or sign in to track stock movements, transfers, and low-stock alerts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/signup" className="btn-primary btn-lg">
              <span>Get Started</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn-secondary btn-lg">
              <span>Log in</span>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
