import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, Box, LayoutDashboard, Menu, X } from 'lucide-react';
import { useAuth } from '../auth.jsx';

export default function PublicNav() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="public-header">
      <div className="public-nav-container">
        {/* Logo & Brand */}
        <Link to="/" className="public-logo" onClick={() => setMobileMenuOpen(false)}>
          <span className="public-logo-icon">
            <Box size={18} strokeWidth={2.2} />
          </span>
          <span>stockroom</span>
        </Link>

        {/* Center Links */}
        <nav className="public-nav-center">
          <NavLink to="/" end className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/features" className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}>
            Features
          </NavLink>
          <a href="/#how-it-works" className="public-nav-link">
            How it Works
          </a>
          <NavLink to="/about" className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}>
            About
          </NavLink>
        </nav>

        {/* Right CTA / Auth actions */}
        <div className="public-nav-right">
          {user ? (
            <Link to="/app/dashboard" className="btn-primary">
              <LayoutDashboard size={15} />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <>
              <Link to="/login" className="nav-login-link">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary">
                <span>Get started</span>
                <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <div className={`public-mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
        <NavLink
          to="/"
          end
          className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          Home
        </NavLink>
        <NavLink
          to="/features"
          className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          Features
        </NavLink>
        <a
          href="/#how-it-works"
          className="public-nav-link"
          onClick={() => setMobileMenuOpen(false)}
        >
          How it Works
        </a>
        <NavLink
          to="/about"
          className={({ isActive }) => `public-nav-link ${isActive ? 'active' : ''}`}
          onClick={() => setMobileMenuOpen(false)}
        >
          About
        </NavLink>

        <div className="mobile-actions">
          {user ? (
            <Link
              to="/app/dashboard"
              className="btn-primary"
              onClick={() => setMobileMenuOpen(false)}
            >
              <LayoutDashboard size={16} />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="btn-secondary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>Log in</span>
              </Link>
              <Link
                to="/signup"
                className="btn-primary"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>Get started</span>
                <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
