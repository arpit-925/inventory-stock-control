import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, Eye, EyeOff, Lock, LockKeyhole, ShieldAlert } from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';
import AuthPreviewPane from '../components/AuthPreviewPane.jsx';

export default function Signup() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [setupStatus, setSetupStatus] = useState(null);
  const [checkingSetup, setCheckingSetup] = useState(true);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // If already authenticated, redirect to dashboard
  if (user) {
    return <Navigate to="/app/dashboard" replace />;
  }

  useEffect(() => {
    let mounted = true;
    api.get('/auth/setup-status')
      .then(({ data }) => {
        if (mounted) setSetupStatus(data);
      })
      .catch((problem) => {
        if (mounted) setError(messageFrom(problem));
      })
      .finally(() => {
        if (mounted) setCheckingSetup(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  function validate() {
    if (!form.name.trim()) {
      setError('Please enter your full name.');
      return false;
    }
    if (!form.email || !form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (!form.password || form.password.length < 12) {
      setError('Password must be at least 12 characters long.');
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/app/onboarding', { replace: true });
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
          {checkingSetup ? (
            <div className="loading-screen" style={{ minHeight: '200px' }}>
              Verifying workspace initialization status…
            </div>
          ) : setupStatus?.isInitialized ? (
            <div>
              <div
                style={{
                  padding: '16px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  marginBottom: '22px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0f766e', marginBottom: '8px' }}>
                  <ShieldAlert size={18} />
                  <strong style={{ fontSize: '14px' }}>Workspace Already Initialized</strong>
                </div>
                <p style={{ margin: 0, color: '#64748b', fontSize: '13px', lineHeight: 1.6 }}>
                  This Stockroom workspace has already established its primary Manager account.
                  For security, staff members cannot register publicly.
                </p>
              </div>

              <div style={{ fontSize: '13px', color: '#475569', lineHeight: 1.6, marginBottom: '24px' }}>
                <strong style={{ display: 'block', color: '#0f172a', marginBottom: '8px' }}>
                  How to access your account:
                </strong>
                <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '8px' }}>
                  <li>
                    <strong>Managers:</strong> Log in with your established manager credentials.
                  </li>
                  <li>
                    <strong>Warehouse Staff:</strong> Contact your inventory manager. Managers create staff accounts and assign location permissions directly inside the workspace.
                  </li>
                </ul>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Link to="/login" className="button primary full">
                  <span>Sign in to your account</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/" className="button secondary full">
                  <span>Return to public homepage</span>
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="auth-header">
                <span className="badge success" style={{ marginBottom: '10px' }}>
                  Initial Deployment Setup
                </span>
                <h1>Initialize your workspace</h1>
                <p>Your inventory, under control in minutes.</p>
              </div>

              {error && (
                <div className="inline-error" style={{ marginBottom: '16px' }}>
                  <LockKeyhole size={15} />
                  <span>{error}</span>
                </div>
              )}

              <form className="form-stack" onSubmit={submit}>
                <label>
                  Full name
                  <input
                    type="text"
                    required
                    disabled={busy}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Alex Morgan"
                  />
                </label>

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
                      autoComplete="new-password"
                      required
                      disabled={busy}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Create a strong password"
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
                  <small className="field-hint">At least 12 characters for Manager security.</small>
                </label>

                <label>
                  Confirm password
                  <div className="input-password-wrapper">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      disabled={busy}
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="Re-enter your password"
                    />
                  </div>
                </label>

                <div style={{ fontSize: '11.5px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Lock size={13} color="#2563eb" />
                  <span>Secured with 12-round bcrypt hashing & replica-set isolation.</span>
                </div>

                <button className="button primary full" type="submit" disabled={busy} style={{ marginTop: '4px' }}>
                  <span>{busy ? 'Initializing workspace…' : 'Create your account'}</span>
                  {!busy && <ArrowRight size={16} />}
                </button>
              </form>

              <div className="auth-footer">
                Already have an account? <Link to="/login">Log in</Link>
              </div>
            </div>
          )}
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
        title="Make room for what’s next."
        subtitle="One workspace for your products, your locations, and your growing ambitions."
      />
    </div>
  );
}
