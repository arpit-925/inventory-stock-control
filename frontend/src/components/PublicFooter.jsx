import { Link } from 'react-router-dom';
import { Box } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="footer-container">
        {/* Brand column */}
        <div className="footer-brand">
          <Link to="/" className="public-logo">
            <span className="public-logo-icon">
              <Box size={18} strokeWidth={2.2} />
            </span>
            <span>stockroom</span>
          </Link>
          <p>
            Centralized multi-location inventory and stock control. Built with an append-only ledger, atomic transfers, and strict role permissions.
          </p>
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

        {/* Application links */}
        <div className="footer-col">
          <h4>Application</h4>
          <ul className="footer-links">
            <li><Link to="/login">Account Login</Link></li>
            <li><Link to="/signup">Workspace Setup</Link></li>
            <li><Link to="/app/dashboard">Live Dashboard</Link></li>
            <li><Link to="/app/inventory">Stock Catalog</Link></li>
            <li><Link to="/app/movements">Ledger History</Link></li>
          </ul>
        </div>

        {/* Architecture links */}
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
          Append-Only Ledger · Multi-Location Stock Control
        </div>
      </div>
    </footer>
  );
}
