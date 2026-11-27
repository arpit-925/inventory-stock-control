import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth.jsx';
const Layout = lazy(() => import('./Layout.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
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

function ManagerOnly({ children }) { return <RequireAuth roles={['manager']}>{children}</RequireAuth>; }
function NotFound() { return <div className="not-found"><h1>Page not found</h1><p>The page may have moved or you may not have access.</p><a className="button secondary" href="/">Return to dashboard</a></div>; }

export default function App() {
  return <AuthProvider><Suspense fallback={<div className="loading-screen">Loading page…</div>}><Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<RequireAuth><Layout /></RequireAuth>}>
      <Route index element={<Dashboard />} />
      <Route path="inventory" element={<Inventory />} />
      <Route path="inventory/:id" element={<ItemDetail />} />
      <Route path="movements" element={<Movements />} />
      <Route path="categories" element={<ManagerOnly><Categories /></ManagerOnly>} />
      <Route path="locations" element={<Locations />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="imports" element={<ManagerOnly><Imports /></ManagerOnly>} />
      <Route path="staff" element={<ManagerOnly><Staff /></ManagerOnly>} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<NotFound />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></Suspense></AuthProvider>;
}
