import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LockKeyhole,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { api, messageFrom } from '../api.js';
import { useAuth } from '../auth.jsx';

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
      // Redirect new manager directly to the onboarding flow
      navigate('/app/onboarding', { replace: true });
    } catch (problem) {
      setError(messageFrom(problem));
    } finally {
      setBusy(false);
    }
  }

  if (checkingSetup) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center', padding: '48px 32px' }}>
          <div className="loading-screen">Verifying workspace initialization status…</div>
        </div>
      </div>
    );
  }

  // If workspace has already been initialized, block public registration
  if (setupStatus?.isInitialized) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <Link to="/" className="back-link" style={{ marginBottom: '20px' }}>
            <ArrowLeft size={15} />
            <span>Back to homepage</span>
          </Link>

          <div className="brand-lockup" style={{ marginBottom: '24px' }}>
            <span className="brand-icon">
              <Boxes size={22} />
            </span>
            <span>Stockroom</span>
          </div>

          <div style={{ padding: '16px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0F766E', marginBottom: '8px' }}>
              <ShieldAlert size={18} />
              <strong style={{ fontSize: '13px' }}>Workspace Already Initialized</strong>
            </div>
            <p style={{ margin: 0, color: '#64748B', fontSize: '12px', lineHeight: 1.6 }}>
              This Stockroom workspace has already established its primary Manager account.
              For security, staff members cannot register publicly.
            </p>
          </div>

          <div style={{ fontSize: '12px', color: '#475569', lineHeight: 1.6, marginBottom: '24px' }}>
            <strong style={{ display: 'block', color: '#0F172A', marginBottom: '6px' }}>How to access your account:</strong>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px' }}>
              <li><strong>Managers:</strong> Log in with your established manager credentials.</li>
              <li><strong>Warehouse Staff:</strong> Contact your inventory manager. Managers create staff accounts and assign location permissions directly inside the workspace.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link to="/login" className="button primary full">
              <span>Sign in to your account</span>
            </Link>
            <Link to="/" className="button secondary full">
              <span>Return to public homepage</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Initial Manager Registration form
  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="back-link" style={{ marginBottom: '20px' }}>
          <ArrowLeft size={15} />
          <span>Back to homepage</span>
        </Link>

        <div className="brand-lockup" style={{ marginBottom: '20px' }}>
          <span className="brand-icon">
            <Boxes size={22} />
          </span>
          <span>Stockroom</span>
        </div>

        <div className="auth-header">
          <span className="badge success" style={{ marginBottom: '8px' }}>
            Initial Deployment Setup
          </span>
          <h1>Initialize Workspace</h1>
          <p>
            Create the primary Manager account. You will have full administrative rights over locations, categories, inventory, and staff.
          </p>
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
              placeholder="e.g. Sarah Connor"
            />
          </label>

          <label>
            Work email address
            <input
              type="email"
              autoComplete="username"
              required
              disabled={busy}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="manager@company.com"
            />
          </label>

          <label>
            Manager password (min 12 characters)
            <div className="input-password-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                disabled={busy}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Choose a strong password"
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

          <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={12} color="#2563EB" />
            <span>Secured with 12-round bcrypt hashing & replica-set isolation.</span>
          </div>

          <button className="button primary full" type="submit" disabled={busy}>
            {busy ? 'Initializing workspace…' : 'Create Manager Account & Continue'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
