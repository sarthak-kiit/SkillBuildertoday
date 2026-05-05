// pages/ForgotPasswordPage.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail]   = useState('');
  const [sent, setSent]     = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true); setError('');
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-page)', fontFamily: "'Inter', sans-serif", padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 420, background: 'var(--bg-white)', borderRadius: 16, padding: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔑</div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
            Forgot Password?
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Enter your email and we'll send you a reset link.
          </p>
        </div>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ background: 'var(--success-bg)', border: '1px solid var(--success)', color: 'var(--success)', padding: '1.25rem', borderRadius: 10, marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✅</div>
              <div style={{ fontWeight: 600 }}>Check your inbox!</div>
              <div style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                If an account with <strong>{email}</strong> exists, you'll receive a password reset link shortly.
              </div>
            </div>
            <Link to="/login" className="btn-primary btn-full" style={{ textDecoration: 'none', display: 'block', textAlign: 'center', padding: '0.7rem' }}>
              Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            {error && <div className="sb-alert sb-alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="sb-form-group">
                <label className="sb-label">Email address</label>
                <input
                  className="sb-input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  required
                />
              </div>
              <button type="submit" className="btn-primary btn-full"
                disabled={loading}
                style={{ padding: '0.7rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
                {loading ? 'Sending…' : 'Send Reset Link'}
              </button>
            </form>
            <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Remember your password?{' '}
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
