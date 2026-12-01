import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, Eye, EyeOff, Info, LockKeyhole } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { messageFrom, wakeServer } from '../api.js';
import AuthPreviewPane from '../components/AuthPreviewPane.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);

  useEffect(() => {
    wakeServer();
  }, []);

  useEffect(() => {
    if (!busy) {
      setSlowNotice(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setSlowNotice(true), 4000);
    return () => window.clearTimeout(timer);
  }, [busy]);

  // If already authenticated, redirect to destination or dashboard
  if (user) {
    return <Navigate to={location.state?.from?.pathname || '/app/dashboard'} replace />;
  }

  function validate() {
    const email = form.email.trim();
    if (!email || !email.includes('@')) {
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
    if (busy) return;
    setError('');

    if (!validate()) return;

    setBusy(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      const destination = location.state?.from?.pathname || '/app/dashboard';
      navigate(destination, { replace: true });
    } catch (problem) {
      setError(messageFrom(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-split-layout">
      {/* Left Form Pane */}
      <div className="auth-left-pane">
        <div className="auth-left-header">
          <Link to="/" className="brand-lockup">
            <span className="brand-icon">
              <Box size={18} strokeWidth={2.2} />
            </span>
            <span>stockroom</span>
          </Link>

          <Link to="/" className="back-link" style={{ margin: 0 }}>
            <ArrowLeft size={15} />
            <span>Back to home</span>
          </Link>
        </div>

        <div className="auth-form-container">
          <div className="auth-header">
            <h1>Welcome back</h1>
            <p>Log in to your Stockroom workspace.</p>
          </div>

          {error && (
            <div className="inline-error" style={{ marginBottom: '16px' }}>
              <LockKeyhole size={15} />
              <span>{error}</span>
            </div>
          )}

          <form className="form-stack" onSubmit={submit}>
            <label>
              Work email
              <input
                type="email"
                autoComplete="username"
                required
                disabled={busy}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.com"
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

            <button className="button primary full" type="submit" disabled={busy} style={{ marginTop: '4px' }}>
              <span>{busy ? 'Signing in…' : 'Log in'}</span>
              {!busy && <ArrowRight size={16} />}
            </button>
            {busy && slowNotice && (
              <p className="field-hint" style={{ margin: '2px 0 0', textAlign: 'center' }} role="status">
                Connecting to server (this may take a few seconds if waking from sleep)…
              </p>
            )}
          </form>

          <div className="auth-footer">
            New to Stockroom? <Link to="/signup">Create workspace</Link>
          </div>

          {/* Evaluator demo credentials guide (not prefilled, no exposed secrets) */}
          <details className="demo-disclosure-box">
            <summary>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Info size={14} /> Evaluator Demo Guide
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
              <p style={{ margin: '4px 0 0', fontSize: '10.5px', color: '#94A3B8' }}>
                Passwords match the values defined in <code>backend/.env</code> (<code>SEED_MANAGER_PASSWORD</code> and <code>SEED_STAFF_PASSWORD</code>).
              </p>
            </div>
          </details>
        </div>

        <div className="auth-left-footer">
          <span>© {new Date().getFullYear()} Stockroom</span>
          <div className="auth-left-footer-links">
            <Link to="/features">Features</Link>
            <Link to="/about">About</Link>
          </div>
        </div>
      </div>

      {/* Right Marketing Pane */}
      <AuthPreviewPane
        eyebrow="YOUR NEXT CHAPTER, ORGANIZED"
        title="Good to have you back."
        subtitle="Your products. Your people. Your progress. Everything is right where you left it."
      />
    </div>
  );
}
