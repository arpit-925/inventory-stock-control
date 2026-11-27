import { useState } from 'react';
import { Boxes, LockKeyhole } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { messageFrom } from '../api.js';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await login(form); navigate(location.state?.from?.pathname || '/', { replace: true }); }
    catch (problem) { setError(messageFrom(problem)); }
    finally { setBusy(false); }
  }
  return <div className="login-page"><div className="login-card">
    <div className="brand-lockup login-brand"><span className="brand-icon"><Boxes size={21} /></span><span>Stockroom</span></div>
    <span className="eyebrow">INVENTORY CONTROL</span><h1>Welcome back</h1><p className="login-copy">Sign in to manage inventory across your locations.</p>
    <form className="form-stack" onSubmit={submit}>
      <label>Email address<input type="email" autoComplete="username" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter your password" /></label>
      {error && <div className="inline-error"><LockKeyhole size={15} />{error}</div>}
      <button className="button primary full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
    <div className="login-foot">Secure access for inventory teams</div>
  </div></div>;
}
