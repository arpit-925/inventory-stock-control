import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth.jsx';

// Public pages
const Home = lazy(() => import('./pages/Home.jsx'));
const Features = lazy(() => import('./pages/Features.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Signup = lazy(() => import('./pages/Signup.jsx'));

// Authenticated layout & application modules
const Layout = lazy(() => import('./Layout.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Inventory = lazy(() => import('./pages/Inventory.jsx'));
const ItemDetail = lazy(() => import('./pages/ItemDetail.jsx'));
const Movements = lazy(() => import('./pages/Movements.jsx'));
const Categories = lazy(() => import('./pages/Categories.jsx'));
const Locations = lazy(() => import('./pages/Locations.jsx'));
const Alerts = lazy(() => import('./pages/Alerts.jsx'));
const Imports = lazy(() => import('./pages/Imports.jsx'));
const Staff = lazy(() => import('./pages/Staff.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Onboarding = lazy(() => import('./pages/Onboarding.jsx'));

function ManagerOnly({ children }) {
  return <RequireAuth roles={['manager']}>{children}</RequireAuth>;
}

function NotFound() {
  return (
    <div className="not-found" style={{ padding: '80px 24px' }}>
      <span className="eyebrow">404 ERROR</span>
      <h1 style={{ fontSize: '32px', margin: '8px 0 12px' }}>Page Not Found</h1>
      <p style={{ maxWidth: '440px', color: '#64748B', lineHeight: 1.6, marginBottom: '24px' }}>
        The page you requested does not exist or may have been relocated.
      </p>
      <div style={{ display: 'flex', gap: '12px' }}>
        <Link className="button primary" to="/app/dashboard">
          Go to Dashboard
        </Link>
        <Link className="button secondary" to="/">
          Return to Homepage
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<div className="loading-screen">Loading Stockroom…</div>}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Authenticated Workspace Application Routes */}
          <Route
            path="/app"
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="inventory/:id" element={<ItemDetail />} />
            <Route path="movements" element={<Movements />} />
            <Route
              path="categories"
              element={
                <ManagerOnly>
                  <Categories />
                </ManagerOnly>
              }
            />
            <Route path="locations" element={<Locations />} />
            <Route path="alerts" element={<Alerts />} />
            <Route
              path="import-export"
              element={
                <ManagerOnly>
                  <Imports />
                </ManagerOnly>
              }
            />
            <Route path="imports" element={<Navigate to="/app/import-export" replace />} />
            <Route
              path="staff"
              element={
                <ManagerOnly>
                  <Staff />
                </ManagerOnly>
              }
            />
            <Route path="settings" element={<Settings />} />
            <Route
              path="onboarding"
              element={
                <ManagerOnly>
                  <Onboarding />
                </ManagerOnly>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Legacy route redirects to new /app/* structure */}
          <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
          <Route path="/inventory" element={<Navigate to="/app/inventory" replace />} />
          <Route path="/inventory/:id" element={<Navigate to="/app/inventory/:id" replace />} />
          <Route path="/movements" element={<Navigate to="/app/movements" replace />} />
          <Route path="/categories" element={<Navigate to="/app/categories" replace />} />
          <Route path="/locations" element={<Navigate to="/app/locations" replace />} />
          <Route path="/alerts" element={<Navigate to="/app/alerts" replace />} />
          <Route path="/imports" element={<Navigate to="/app/import-export" replace />} />
          <Route path="/import-export" element={<Navigate to="/app/import-export" replace />} />
          <Route path="/staff" element={<Navigate to="/app/staff" replace />} />
          <Route path="/settings" element={<Navigate to="/app/settings" replace />} />

          {/* Catch-all 404 for unknown public paths */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
