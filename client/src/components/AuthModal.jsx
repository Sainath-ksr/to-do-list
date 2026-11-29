import { useState, useMemo } from 'react';
import { register, login } from '../api/tasks';

export default function AuthModal({ onLoginSuccess, onError }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Compute password checks for register mode
  const checks = useMemo(() => {
    return [
      { id: 'len', label: 'At least 8 characters', valid: password.length >= 8 },
      { id: 'upper', label: 'One uppercase letter (A-Z)', valid: /[A-Z]/.test(password) },
      { id: 'lower', label: 'One lowercase letter (a-z)', valid: /[a-z]/.test(password) },
      { id: 'num', label: 'One number (0-9)', valid: /[0-9]/.test(password) },
      { id: 'special', label: 'One special symbol (!@#$%^&*)', valid: /[\W_]/.test(password) },
    ];
  }, [password]);

  const passedCount = checks.filter((c) => c.valid).length;
  const isStrong = passedCount === checks.length;

  const strengthMeta = useMemo(() => {
    if (!password) return { label: '', color: '', percent: 0 };
    if (passedCount <= 2) return { label: 'Weak', color: '#f43f5e', percent: 30 };
    if (passedCount <= 4) return { label: 'Medium', color: '#f59e0b', percent: 70 };
    return { label: 'Strong & Secure ✨', color: '#10b981', percent: 100 };
  }, [password, passedCount]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isRegister) {
      if (!name.trim()) {
        onError('Name is required');
        return;
      }
      if (!isStrong) {
        onError('Please meet all strong password requirements before continuing.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isRegister) {
        const res = await register({ name, email, password });
        onLoginSuccess(res.data.data.user, res.data.data.token, 'Registration successful! Welcome 🎉');
      } else {
        const res = await login({ email, password });
        onLoginSuccess(res.data.data.user, res.data.data.token, 'Welcome back! 👋');
      }
    } catch (err) {
      onError(err?.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card card">
        <div className="auth-header">
          <h2 className="auth-title">
            {isRegister ? 'Create an Account' : 'Welcome to TaskFlow'}
          </h2>
          <p className="auth-subtitle">
            {isRegister
              ? 'Sign up with your email to start organizing your projects and personal tasks.'
              : 'Sign in to access your synchronized tasks, categories, and calendar.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {isRegister && (
            <div className="form-group">
              <label htmlFor="name">Your Name</label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Alice Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required={isRegister}
                autoComplete="name"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="password">Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  padding: 0,
                  fontWeight: 600,
                }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder={isRegister ? 'Enter a strong password' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />

            {/* Live Password Strength Meter & Checklist in Register Mode */}
            {isRegister && password && (
              <div className="password-strength-container" style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Strength:</span>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: strengthMeta.color }}>
                    {strengthMeta.label}
                  </span>
                </div>
                <div style={{ height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${strengthMeta.percent}%`,
                      background: strengthMeta.color,
                      transition: 'all 0.3s ease',
                      borderRadius: '99px',
                    }}
                  />
                </div>

                <div className="password-checklist" style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {checks.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        fontSize: '0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: c.valid ? '#10b981' : 'var(--text-muted)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <span>{c.valid ? '✓' : '○'}</span>
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={loading || (isRegister && !isStrong)}
          >
            {loading ? 'Processing...' : isRegister ? 'Create Secure Account ✨' : 'Sign In →'}
          </button>
        </form>

        <div className="auth-switch">
          <span>
            {isRegister ? 'Already have an account?' : "Don't have an account yet?"}
          </span>
          <button
            type="button"
            className="auth-switch-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setPassword('');
            }}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  );
}
