import { useState, useMemo } from 'react';
import { register, login, resetPassword } from '../api/tasks';

export default function AuthModal({ onLoginSuccess, onError }) {
  // mode: 'login' | 'register' | 'forgot'
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');

  // Compute password checks for register & forgot password modes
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
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const strengthMeta = useMemo(() => {
    if (!password) return { label: '', color: '', percent: 0 };
    if (passedCount <= 2) return { label: 'Weak', color: '#f43f5e', percent: 30 };
    if (passedCount <= 4) return { label: 'Medium', color: '#f59e0b', percent: 70 };
    return { label: 'Strong & Secure ✨', color: '#10b981', percent: 100 };
  }, [password, passedCount]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setPassword('');
    setConfirmPassword('');
    setResetSuccessMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'register') {
      if (!name.trim()) {
        onError('Name is required');
        return;
      }
      if (!isStrong) {
        onError('Please meet all strong password requirements before continuing.');
        return;
      }
    } else if (mode === 'forgot') {
      if (!isStrong) {
        onError('Please meet all strong password requirements for your new password.');
        return;
      }
      if (password !== confirmPassword) {
        onError('New password and confirm password do not match.');
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await register({ name, email, password });
        onLoginSuccess(res.data.data.user, res.data.data.token, 'Registration successful! Welcome 🎉');
      } else if (mode === 'login') {
        const res = await login({ email, password });
        onLoginSuccess(res.data.data.user, res.data.data.token, 'Welcome back! 👋');
      } else if (mode === 'forgot') {
        const res = await resetPassword({ email, newPassword: password });
        setResetSuccessMessage(res.data.message || 'Password reset successfully!');
        setPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      onError(err?.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card card">
        <div className="auth-header">
          <h2 className="auth-title">
            {mode === 'register' && 'Create an Account'}
            {mode === 'login' && 'Welcome to TaskFlow'}
            {mode === 'forgot' && 'Reset Your Password'}
          </h2>
          <p className="auth-subtitle">
            {mode === 'register' && 'Sign up with your email to start organizing your projects and personal tasks.'}
            {mode === 'login' && 'Sign in to access your synchronized tasks, categories, and calendar.'}
            {mode === 'forgot' && 'Enter your registered email, choose your new password, and confirm it.'}
          </p>
        </div>

        {resetSuccessMessage ? (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#6ee7b7',
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.92rem',
                lineHeight: 1.5,
                marginBottom: '20px',
              }}
            >
              ✓ {resetSuccessMessage}
            </div>
            <button
              type="button"
              className="btn-primary auth-submit-btn"
              onClick={() => switchMode('login')}
            >
              Return to Sign In →
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="name">Your Name</label>
                <input
                  id="name"
                  type="text"
                  placeholder="e.g. Alice Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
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

            {/* Password Field */}
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="password">
                  {mode === 'forgot' ? 'New Password' : 'Password'}
                </label>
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
                placeholder={
                  mode === 'login'
                    ? 'Enter your password'
                    : mode === 'forgot'
                    ? 'Enter your new strong password'
                    : 'Enter a strong password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />

              {/* Forgot password link visible right under password field during login */}
              {mode === 'login' && (
                <div style={{ textAlign: 'right', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent-cyan)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              {/* Live Password Strength Meter & Checklist in Register or Forgot Password mode */}
              {(mode === 'register' || mode === 'forgot') && password && (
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

            {/* Confirm New Password Field (Specifically in Forgot Password mode) */}
            {mode === 'forgot' && (
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="confirmPassword">Confirm New Password</label>
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your new password to confirm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                />

                {confirmPassword && (
                  <div
                    style={{
                      marginTop: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      color: passwordsMatch ? '#10b981' : '#f43f5e',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <span>{passwordsMatch ? '✓' : '✕'}</span>
                    <span>{passwordsMatch ? 'Passwords match perfectly' : 'Passwords do not match yet'}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary auth-submit-btn"
              disabled={
                loading ||
                (mode === 'register' && !isStrong) ||
                (mode === 'forgot' && (!isStrong || !passwordsMatch))
              }
            >
              {loading
                ? 'Processing...'
                : mode === 'register'
                ? 'Create Secure Account ✨'
                : mode === 'forgot'
                ? 'Reset & Confirm Password 🔒'
                : 'Sign In →'}
            </button>
          </form>
        )}

        <div className="auth-switch">
          {mode === 'login' && (
            <>
              <span>Don&apos;t have an account yet?</span>
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => switchMode('register')}
              >
                Create an account
              </button>
            </>
          )}

          {mode === 'register' && (
            <>
              <span>Already have an account?</span>
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
            </>
          )}

          {mode === 'forgot' && (
            <>
              <span>Remembered your password?</span>
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => switchMode('login')}
              >
                Back to Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
