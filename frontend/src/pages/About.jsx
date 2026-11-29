import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  Database,
  History,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import PublicNav from '../components/PublicNav.jsx';
import PublicFooter from '../components/PublicFooter.jsx';

export default function About() {
  return (
    <div className="public-site">
      <PublicNav />

      <div className="page-container">
        <div className="page-hero">
          <div className="hero-badge">
            <Boxes size={14} />
            <span>Architecture & Engineering Principles</span>
          </div>
          <h1>About Stockroom</h1>
          <p>
            Stockroom was built from first principles to solve the fundamental flaw of legacy inventory software: mutable stock columns and silent balance drift.
          </p>
        </div>

        {/* Two-column architectural principles */}
        <div className="about-grid">
          <div className="about-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '8px', background: '#EFF6FF', borderRadius: '8px', color: '#2563EB' }}>
                <Database size={22} />
              </div>
              <h3 style={{ margin: 0 }}>The Double-Entry Ledger Philosophy</h3>
            </div>
            <p>
              Traditional inventory systems update an on-hand integer column whenever stock moves. When concurrent requests collide, network retries fail, or bugs corrupt a row, the physical stock diverges from the database with no explanation.
            </p>
            <p>
              Stockroom follows the same mathematical principles as modern double-entry banking systems: <strong>stock is never stored as an editable quantity</strong>. Instead, every physical action (receipt, issue, transfer, or reasoned adjustment) creates an immutable movement record.
            </p>
            <p>
              On-hand balances are derived by aggregating the ledger. To verify an item's balance, you simply sum its history.
            </p>
          </div>

          <div className="about-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '8px', background: '#EFF6FF', borderRadius: '8px', color: '#2563EB' }}>
                <Lock size={22} />
              </div>
              <h3 style={{ margin: 0 }}>Concurrency & Transaction Safety</h3>
            </div>
            <p>
              High-velocity warehouses experience simultaneous requests on the same SKU. If two operators attempt to issue the last remaining unit at the exact same moment, standard systems allow negative stock or duplicate fulfillment.
            </p>
            <p>
              Stockroom implements a dedicated <code>InventoryGuard</code> versioning mechanism coupled with MongoDB replica-set transactions. Any write to an item's ledger locks the item's coordination record within the transaction.
            </p>
            <p>
              Competing writes conflict at the database level and are safely serialized, guaranteeing that available quantity checks remain authoritative.
            </p>
          </div>

          <div className="about-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '8px', background: '#EFF6FF', borderRadius: '8px', color: '#2563EB' }}>
                <ShieldCheck size={22} />
              </div>
              <h3 style={{ margin: 0 }}>Role-Based Location Isolation</h3>
            </div>
            <p>
              Enterprise organizations cannot allow operators in one region or warehouse to tamper with or view inventory in another.
            </p>
            <p>
              Stockroom enforces authorization on the server:
            </p>
            <p>
              • <strong>Inventory Managers</strong> maintain global visibility, configure master categories, create facilities, and provision staff.
            </p>
            <p>
              • <strong>Warehouse Staff</strong> are bound strictly to assigned locations. Movement APIs verify location access server-side before executing any write.
            </p>
          </div>

          <div className="about-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '8px', background: '#EFF6FF', borderRadius: '8px', color: '#2563EB' }}>
                <Zap size={22} />
              </div>
              <h3 style={{ margin: 0 }}>SaaS Product Design Philosophy</h3>
            </div>
            <p>
              Industrial and warehouse software is notorious for dark, cluttered, and confusing interfaces that cause operator mistakes.
            </p>
            <p>
              Stockroom adheres to a clean, high-contrast light design system:
            </p>
            <p>
              • Crisp white surfaces with subtle slate borders (<code>#E2E8F0</code>) and clear tabular layouts.
            </p>
            <p>
              • Deep slate typography (<code>#0F172A</code>) engineered for rapid readability in demanding warehouse environments.
            </p>
            <p>
              • Zero dark mode, zero low-contrast elements, zero distracting animations—just speed, clarity, and precision.
            </p>
          </div>
        </div>

        {/* Technology Stack Specifications */}
        <div className="about-card" style={{ marginBottom: '48px' }}>
          <h3 style={{ marginBottom: '16px' }}>Technology Stack & Verification</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
            <div>
              <strong style={{ color: '#0F172A', display: 'block', marginBottom: '6px' }}>Frontend Layer</strong>
              <span style={{ color: '#64748B', fontSize: '13px', lineHeight: 1.6 }}>
                React 18, Vite 6, React Router 7, Axios, Lucide Icons, and Recharts for responsive charting.
              </span>
            </div>
            <div>
              <strong style={{ color: '#0F172A', display: 'block', marginBottom: '6px' }}>Backend API</strong>
              <span style={{ color: '#64748B', fontSize: '13px', lineHeight: 1.6 }}>
                Node.js, Express 5, Zod input validation, Helmet, CORS, and sliding-window rate limiting.
              </span>
            </div>
            <div>
              <strong style={{ color: '#0F172A', display: 'block', marginBottom: '6px' }}>Database Engine</strong>
              <span style={{ color: '#64748B', fontSize: '13px', lineHeight: 1.6 }}>
                MongoDB with Mongoose schemas, immutable event models, and multi-document replica-set transactions.
              </span>
            </div>
            <div>
              <strong style={{ color: '#0F172A', display: 'block', marginBottom: '6px' }}>Authentication & Hash</strong>
              <span style={{ color: '#64748B', fontSize: '13px', lineHeight: 1.6 }}>
                bcryptjs password hashing with 12 rounds and HMAC-SHA256 JWT tokens with 32+ character secrets.
              </span>
            </div>
          </div>
        </div>

        {/* Call to action */}
        <div className="public-cta-box">
          <h2>Ready to Explore the Platform?</h2>
          <p>
            Experience the Stockroom difference today. Initialize your workspace or log in to manage your inventory.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
            <Link to="/signup" className="btn-primary btn-lg">
              <span>Get Started</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn-secondary btn-lg">
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}
