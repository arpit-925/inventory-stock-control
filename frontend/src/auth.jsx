import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, clearStoredToken, getStoredToken, setStoredToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !getStoredToken());

  useEffect(() => {
    const unauthorized = () => {
      clearStoredToken();
      setUser(null);
    };
    window.addEventListener('stockroom:unauthorized', unauthorized);

    const token = getStoredToken();
    if (!token) {
      setReady(true);
      return () => window.removeEventListener('stockroom:unauthorized', unauthorized);
    }

    api.get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => {
        clearStoredToken();
        setUser(null);
      })
      .finally(() => setReady(true));

    return () => window.removeEventListener('stockroom:unauthorized', unauthorized);
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    async login(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      setStoredToken(data.token);
      setUser(data.user);
      return data;
    },
    async register(credentials) {
      const { data } = await api.post('/auth/register', credentials);
      setStoredToken(data.token);
      setUser(data.user);
      return data;
    },
    logout() {
      clearStoredToken();
      setUser(null);
    },
  }), [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function RequireAuth({ children, roles }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <div className="loading-screen">Loading your workspace…</div>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/app/dashboard" replace />;
  }
  return children;
}
