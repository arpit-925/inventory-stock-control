import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  FileInput,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Settings,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

const workspaceLinks = [
  { to: '/app/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/app/inventory', label: 'Inventory', icon: Package },
  { to: '/app/categories', label: 'Categories', icon: Tags, manager: true },
  { to: '/app/locations', label: 'Locations', icon: MapPin },
  { to: '/app/movements', label: 'Stock movements', icon: ArrowLeftRight },
  { to: '/app/alerts', label: 'Stock alerts', icon: Bell, alert: true },
  { to: '/app/import-export', label: 'Imports & exports', icon: FileInput, manager: true },
  { to: '/app/staff', label: 'Team members', icon: Users, manager: true },
];

const preferenceLinks = [
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

const allLinks = [...workspaceLinks, ...preferenceLinks];

const titleFor = (path) => {
  if (path.startsWith('/app/inventory/')) return 'Item details';
  if (path.startsWith('/app/onboarding')) return 'Workspace onboarding';
  return allLinks.find((link) => link.to === path)?.label || 'Overview';
};

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const [alertCount, setAlertCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const refresh = () => api.get('/alerts/count').then(({ data }) => setAlertCount(data.count)).catch(() => {});
    refresh();
    window.addEventListener('stockroom:refresh-alerts', refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.removeEventListener('stockroom:refresh-alerts', refresh);
      window.clearInterval(timer);
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const shownWorkspace = workspaceLinks.filter((link) => !link.manager || user?.role === 'manager');

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleQuickSearch(event) {
    event.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/app/inventory?q=${encodeURIComponent(q)}` : '/app/inventory');
  }

  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Link to="/" className="brand-lockup">
            <span className="brand-icon">
              <Box size={18} strokeWidth={2.2} />
            </span>
            <span>stockroom</span>
          </Link>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="workspace-switcher">
          <span className="workspace-switcher-icon">
            <Box size={16} />
          </span>
          <div className="workspace-switcher-info">
            <strong>Stockroom</strong>
            <small>{user?.role === 'manager' ? 'Manager workspace' : 'Staff workspace'}</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="side-nav" aria-label="Workspace navigation">
          {shownWorkspace.map(({ to, label, icon: Icon, alert }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={17} strokeWidth={1.9} />
              <span>{label}</span>
              {alert && alertCount > 0 && <span className="nav-count">{alertCount}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="workspace-label" style={{ marginTop: '18px' }}>PREFERENCES</div>

        <nav className="side-nav" aria-label="Preferences navigation">
          {preferenceLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={17} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status-card">
            <div className="sidebar-status-head">
              <span>Ledger engine</span>
              <span className="status-dot active" />
            </div>
            <div className="sidebar-status-sub">
              <span>Replica Set Active</span>
            </div>
          </div>

          <button className="profile-row" onClick={() => setProfileOpen((open) => !open)}>
            <span className="avatar">
              {user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
            </span>
            <span className="profile-text">
              <strong>{user?.name}</strong>
              <small>{user?.role === 'manager' ? 'Inventory manager' : 'Warehouse staff'}</small>
            </span>
            <ChevronDown size={15} />
          </button>

          {profileOpen && (
            <div className="profile-menu">
              <div className="profile-email">{user?.email}</div>
              <button onClick={signOut}>
                <LogOut size={15} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              <Link to="/app/dashboard" style={{ color: 'inherit' }}>
                Workspace
              </Link>
              <ChevronRight className="breadcrumb-separator" size={14} />
              <strong>{titleFor(location.pathname)}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <form className="topbar-search" onSubmit={handleQuickSearch}>
              <Search size={15} />
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Search products and SKUs"
                placeholder="Search products, SKUs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="kbd-hint">⌘K</span>
            </form>

            <button
              className="notification-button"
              aria-label={`${alertCount} low stock alerts`}
              onClick={() => navigate('/app/alerts')}
            >
              <Bell size={18} />
              {alertCount > 0 && <span />}
            </button>

            <Link to="/app/settings" className="top-user" aria-label="Account settings">
              <span className="avatar small">
                {user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
              </span>
              <span>{user?.name?.split(' ')[0]}</span>
            </Link>
          </div>
        </header>

        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
