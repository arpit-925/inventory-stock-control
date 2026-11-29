import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Boxes,
  ChevronDown,
  ChevronLeft,
  FileInput,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Settings,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { api } from './api.js';
import { useAuth } from './auth.jsx';

const links = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/inventory', label: 'Inventory', icon: Package },
  { to: '/app/categories', label: 'Categories', icon: Tags, manager: true },
  { to: '/app/locations', label: 'Locations', icon: MapPin },
  { to: '/app/movements', label: 'Stock movements', icon: Activity },
  { to: '/app/alerts', label: 'Low stock alerts', icon: Bell, alert: true },
  { to: '/app/import-export', label: 'Imports & exports', icon: FileInput, manager: true },
  { to: '/app/staff', label: 'Staff management', icon: Users, manager: true },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

const titleFor = (path) => {
  if (path.startsWith('/app/inventory/')) return 'Item details';
  if (path.startsWith('/app/onboarding')) return 'Workspace onboarding';
  return links.find((link) => link.to === path)?.label || 'Inventory workspace';
};

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [alertCount, setAlertCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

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

  const shown = links.filter((link) => !link.manager || user?.role === 'manager');

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <Link to="/" className="brand-lockup">
            <span className="brand-icon"><Boxes size={20} /></span>
            <span>Stockroom</span>
          </Link>
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="workspace-label">INVENTORY WORKSPACE</div>

        <nav className="side-nav">
          {shown.map(({ to, label, icon: Icon, alert }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {alert && alertCount > 0 && <span className="nav-count">{alertCount}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-indicator">
            <span />
            Replica Set Active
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
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <Link to="/app/dashboard" style={{ color: 'inherit' }}>Workspace</Link>
            <ChevronLeft className="breadcrumb-separator" size={14} />
            <strong>{titleFor(location.pathname)}</strong>
          </div>
          <div className="topbar-actions">
            <button
              className="notification-button"
              aria-label={`${alertCount} low stock alerts`}
              onClick={() => navigate('/app/alerts')}
            >
              <Bell size={18} />
              {alertCount > 0 && <span />}
            </button>
            <div className="top-user">
              <span className="avatar small">{user?.name?.[0]}</span>
              <span>{user?.name?.split(' ')[0]}</span>
            </div>
          </div>
        </header>

        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
