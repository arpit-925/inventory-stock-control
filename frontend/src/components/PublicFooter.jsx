import { Link } from 'react-router-dom';
import { Boxes, ShieldCheck, Database, Layers } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="footer-container">
        {/* Brand column */}
        <div className="footer-brand">
          <Link to="/" className="public-logo">
            <span className="public-logo-icon">
              <Boxes size={20} />
            </span>
            <span>Stockroom</span>
          </Link>
          <p>
            Enterprise-grade multi-location inventory and stock control. Built with an append-only ledger, transactional guarantees, and strict role permissions.
          </p>
          <div style={{ display: 'flex', gap: '14px', color: '#64748B', fontSize: '11px', marginTop: '4px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <ShieldCheck size={14} color="#2563EB" /> Zero Drift
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Database size={14} color="#0F766E" /> Replica Set
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Layers size={14} color="#7C3AED" /> Atomic Auditing
            </span>
          </div>
        </div>

        {/* Product links */}
        <div className="footer-col">
          <h4>Product</h4>
          <ul className="footer-links">
            <li><Link to="/features">All 9 Features</Link></li>
            <li><a href="/#how-it-works">How it Works</a></li>
            <li><Link to="/features#ledger">Ledger Engine</Link></li>
            <li><Link to="/features#transfers">Atomic Transfers</Link></li>
            <li><Link to="/features#alerts">Low-Stock Alerts</Link></li>
          </ul>
        </div>

        {/* Platform links */}
        <div className="footer-col">
          <h4>Application</h4>
          <ul className="footer-links">
            <li><Link to="/login">Account Login</Link></li>
            <li><Link to="/signup">Initial Workspace Setup</Link></li>
            <li><Link to="/app/dashboard">Live Dashboard</Link></li>
            <li><Link to="/app/inventory">Stock Catalog</Link></li>
            <li><Link to="/app/movements">Ledger Audit History</Link></li>
          </ul>
        </div>

        {/* Company & Architecture */}
        <div className="footer-col">
          <h4>Architecture</h4>
          <ul className="footer-links">
            <li><Link to="/about">System Architecture</Link></li>
            <li><Link to="/about#security">Security & Roles</Link></li>
            <li><Link to="/about#concurrency">Concurrency Controls</Link></li>
            <li><a href="/api/health" target="_blank" rel="noreferrer">API Health Check</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div>
          © {new Date().getFullYear()} Stockroom Inventory Systems. All rights reserved.
        </div>
        <div>
          Light Theme B2B SaaS Architecture · Built for High-Precision Operations
        </div>
      </div>
    </footer>
  );
}
