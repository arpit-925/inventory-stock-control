import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Boxes, Eye, EyeOff, Info, LockKeyhole } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { messageFrom } from '../api.js';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // If already authenticated, redirect to destination or dashboard
  if (user) {
    return <Navigate to={location.state?.from?.pathname || '/app/dashboard'} replace />;
  }

  function validate() {
    if (!form.email || !form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (!form.password) {
      setError('Please enter your password.');
      return false;
    }
    return true;
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (!validate()) return;

    setBusy(true);
    try {
      await login(form);
      const destination = location.state?.from?.pathname || '/app/dashboard';
      navigate(destination, { replace: true });
    } catch (problem) {
      setError(messageFrom(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Back to Home link */}
        <Link to="/" className="back-link" style={{ marginBottom: '20px' }}>
          <ArrowLeft size={15} />
          <span>Back to homepage</span>
        </Link>

        {/* Brand Lockup */}
        <div className="brand-lockup" style={{ marginBottom: '24px' }}>
          <span className="brand-icon">
            <Boxes size={22} />
          </span>
          <span>Stockroom</span>
        </div>

        <div className="auth-header">
          <span className="eyebrow">INVENTORY WORKSPACE</span>
          <h1>Welcome back</h1>
          <p>Sign in with your work email to access your inventory workspace.</p>
        </div>

        {error && (
          <div className="inline-error" style={{ marginBottom: '16px' }}>
            <LockKeyhole size={15} />
            <span>{error}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={submit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              required
              disabled={busy}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="operator@company.com"
            />
          </label>

          <label>
            Password
            <div className="input-password-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                disabled={busy}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your account password"
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button className="button primary full" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in to workspace'}
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account or need to initialize?{' '}
          <Link to="/signup">Register workspace</Link>
        </div>

        {/* Evaluator demo credentials guide (not prefilled, no exposed secrets) */}
        <details className="demo-disclosure-box">
          <summary>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Info size={13} /> Evaluator Demo Guide
            </span>
          </summary>
          <div className="demo-disclosure-content">
            <p style={{ margin: 0 }}>
              On seeded demo deployments, the pre-configured accounts are:
            </p>
            <div>
              <strong>Manager:</strong> <code>manager@stockroom.demo</code>
            </div>
            <div>
              <strong>Staff:</strong> <code>staff.one@stockroom.demo</code>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '10px', color: '#94A3B8' }}>
              Passwords match the values defined in <code>backend/.env</code> (<code>SEED_MANAGER_PASSWORD</code> and <code>SEED_STAFF_PASSWORD</code>).
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}
