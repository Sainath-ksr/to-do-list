import { useState } from 'react';
import { register, login } from '../api/tasks';

export default function AuthModal({ onLoginSuccess, onError }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          onError('Name is required');
          setLoading(false);
          return;
        }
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
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Processing...' : isRegister ? 'Create Account ✨' : 'Sign In →'}
          </button>
        </form>

        <div className="auth-switch">
          <span>
            {isRegister ? 'Already have an account?' : "Don't have an account yet?"}
          </span>
          <button
            type="button"
            className="auth-switch-link"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </div>
      </div>
    </div>
  );
}
