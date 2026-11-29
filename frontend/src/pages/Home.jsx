import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  History,
  Layers,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import PublicNav from '../components/PublicNav.jsx';
import PublicFooter from '../components/PublicFooter.jsx';
import DashboardPreview from '../components/DashboardPreview.jsx';

const implementedFeatures = [
  {
    title: '1. Centralized Inventory Management',
    desc: 'Unified product catalog tracking SKUs, categories, units of measure, descriptions, and real-time ledger-computed on-hand balances without mutable balance caches.',
    icon: Package,
    color: 'blue',
    tag: 'Core Ledger',
  },
  {
    title: '2. Multi-location Stock Tracking',
    desc: 'Isolate stock across central warehouses, regional distribution hubs, and project sites with strict per-location visibility and filtering.',
    icon: MapPin,
    color: 'teal',
    tag: 'Multi-Location',
  },
  {
    title: '3. Stock Receipts and Issues',
    desc: 'Record supplier intake and outbound fulfillment through immutable ledger events with audit references, quantities, and user attribution.',
    icon: Activity,
    color: 'blue',
    tag: 'Audit Trail',
  },
  {
    title: '4. Stock Transfers',
    desc: 'Move stock atomically between authorized locations within a single database transaction, eliminating loss or discrepancies during transit.',
    icon: Truck,
    color: 'violet',
    tag: 'Atomic Transactions',
  },
  {
    title: '5. Low-stock Alerts',
    desc: 'Automatic threshold monitoring flagging items at or below reorder levels. Features dismissible notifications that re-arm once replenished.',
    icon: ShieldCheck,
    color: 'amber',
    tag: 'Automated Protection',
  },
  {
    title: '6. Inventory Reports and Analytics',
    desc: 'Visual dashboards with 4, 8, and 12-week turnover metrics, category mix distribution, and location volume comparisons.',
    icon: TrendingUp,
    color: 'blue',
    tag: 'Live Insights',
  },
  {
    title: '7. Staff and Role Management',
    desc: 'Strict server-side role separation between Manager oversight and Staff execution, with location-specific assignment enforcement.',
    icon: Users,
    color: 'teal',
    tag: 'Role Security',
  },
  {
    title: '8. CSV Import and Export',
    desc: 'Bulk item catalog upload with row-by-row validation error reports, plus one-click CSV export of stock positions by item and location.',
    icon: FileSpreadsheet,
    color: 'violet',
    tag: 'Data Exchange',
  },
  {
    title: '9. Item Movement History',
    desc: 'Complete append-only audit log per item detailing every historical receipt, issue, transfer, reasoned adjustment, and staff note.',
    icon: History,
    color: 'blue',
    tag: 'Permanent Record',
  },
];

const threeSteps = [
  {
    num: '1',
    title: 'Create your Stockroom account',
    desc: 'Initialize the workspace with your primary Manager account. Establish your secure credentials with industry-standard bcrypt encryption.',
  },
  {
    num: '2',
    title: 'Add inventory items and locations',
    desc: 'Set up warehouses, distribution centers, and item categories. Ingest your catalog manually or through our bulk CSV importer.',
  },
  {
    num: '3',
    title: 'Track stock, manage movements and monitor alerts',
    desc: 'Execute receipts, issues, and transfers backed by an immutable ledger while automated alerts prevent stock shortages in real time.',
  },
];

const benefits = [
  {
    icon: Database,
    title: 'Zero Balance Drift (Pure Ledger)',
    desc: 'Unlike legacy ERPs that write mutable balance columns prone to drift, Stockroom computes stock on-the-fly from an append-only event log.',
  },
  {
    icon: Lock,
    title: 'Atomic Multi-Location Transfers',
    desc: 'Transfers execute inside isolated MongoDB replica-set transactions. Decrementing source and incrementing destination happen together or not at all.',
  },
  {
    icon: ShieldCheck,
    title: 'Staff Scoped to Assigned Locations',
    desc: 'Warehouse operators only view and execute movements for sites they are explicitly assigned to, preventing unauthorized access.',
  },
  {
    icon: Layers,
    title: 'Concurrency-Guarded Ledger',
    desc: 'Monotonically incrementing per-item version locks serialize concurrent writers, preventing simultaneous negative stock conditions.',
  },
];

export default function Home() {
  return (
    <div className="public-site">
      <PublicNav />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-badge">
          <Boxes size={14} />
          <span>Professional Multi-Location Inventory Platform</span>
        </div>

        <h1 className="hero-title">
          Take Control of Your Inventory.
        </h1>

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

        {/* Trust Badges */}
        <div className="trust-bar">
          <div className="trust-item">
            <CheckCircle2 size={16} />
            <span>100% Append-Only Ledger</span>
          </div>
          <div className="trust-item">
            <CheckCircle2 size={16} />
            <span>Multi-Location Isolation</span>
          </div>
          <div className="trust-item">
            <CheckCircle2 size={16} />
            <span>Replica Set Transactions</span>
          </div>
          <div className="trust-item">
            <CheckCircle2 size={16} />
            <span>Role-Based Access Control</span>
          </div>
        </div>

        {/* Real Product Dashboard Preview */}
        <DashboardPreview />
      </section>

      {/* Features Section */}
      <section id="features" className="public-section">
        <div className="section-header">
          <span className="section-eyebrow">Production-Ready Capabilities</span>
          <h2 className="section-title">Built for Precision, Scale, and Reliability</h2>
          <p className="section-desc">
            Explore the 9 fully implemented modules powering Stockroom's inventory control engine. No mockups, no missing pieces—every capability is backed by tested backend APIs.
          </p>
        </div>

        <div className="features-grid">
          {implementedFeatures.map((feat, index) => {
            const Icon = feat.icon;
            return (
              <div key={index} className="feature-card">
                <div className={`feature-icon-box ${feat.color}`}>
                  <Icon size={22} />
                </div>
                <h3>{feat.title}</h3>
                <p>{feat.desc}</p>
                <span className="feature-tag">{feat.tag}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="public-section" style={{ background: '#FFFFFF', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0' }}>
        <div className="section-header">
          <span className="section-eyebrow">Simple Workflow</span>
          <h2 className="section-title">How Stockroom Works</h2>
          <p className="section-desc">
            Get up and running in minutes with a guided three-step initialization process designed for modern operations teams.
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

      {/* Product Benefits Section */}
      <section className="public-section">
        <div className="section-header">
          <span className="section-eyebrow">Enterprise Architecture</span>
          <h2 className="section-title">Why Inventory Teams Trust Stockroom</h2>
          <p className="section-desc">
            Engineered from first principles with mathematical ledger integrity and strict authorization boundaries.
          </p>
        </div>

        <div className="benefits-grid">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <div key={i} className="benefit-card">
                <div className="benefit-icon">
                  <Icon size={20} />
                </div>
                <div className="benefit-body">
                  <h3>{b.title}</h3>
                  <p>{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Call To Action Section */}
      <section className="public-section" style={{ paddingTop: '20px' }}>
        <div className="public-cta-box">
          <h2>Ready to Streamline Your Inventory Operations?</h2>
          <p>
            Join modern warehouses and distribution hubs using Stockroom to prevent shortages, eliminate balance discrepancies, and track every movement.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link to="/signup" className="btn-primary btn-lg">
              <span>Get Started Now</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn-secondary btn-lg">
              <span>Sign In to Workspace</span>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
