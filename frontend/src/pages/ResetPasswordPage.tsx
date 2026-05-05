// pages/ResetPasswordPage.tsx
import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { resetPassword } from '../services/api';

const PWD_REGEX = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&^()_+=\-])[A-Za-z\d@$!%*#?&^()_+=\-]{8,}$/;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [password, setPassword]   = useState('');
  const [confirm, setConfirm]     = useState('');
  const [showPwd, setShowPwd]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const [success, setSuccess]     = useState(false);
  const [error, setError]         = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PWD_REGEX.test(password)) {
      setError('Password must be at least 8 characters with letters, numbers and a special character.');
      return;
    }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (!token) { setError('Invalid or missing reset token.'); return; }
    setLoading(true); setError('');
    try {
      await resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password. The link may have expired.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-page)', fontFamily: "'Inter', sans-serif", padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 420, background: 'var(--bg-white)', borderRadius: 16, padding: '2.5rem', boxShadow: 'var(--shadow-lg)' }}>

        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔐</div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
            Reset Password
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Enter your new password below.
          </p>
        </div>

        {success ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ background: 'var(--success-bg)', border: '1px solid var(--success)', color: 'var(--success)', padding: '1.25rem', borderRadius: 10, marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✅</div>
              <div style={{ fontWeight: 600 }}>Password reset successful!</div>
              <div style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>Redirecting to sign in…</div>
            </div>
          </div>
        ) : (
          <>
            {error && <div className="sb-alert sb-alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="sb-form-group">
                <label className="sb-label">New Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="sb-input"
                    type={showPwd ? 'text' : 'password'}
                    placeholder="Min 8 chars, letter + number + symbol"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    style={{ paddingRight: '2.75rem' }}
                    required
                  />
                  <button type="button" onClick={() => setShowPwd(p => !p)} style={{
                    position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.85rem',
                  }}>{showPwd ? '🙈' : '👁️'}</button>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                  Must be 8+ characters with at least one letter, number, and special character
                </div>
              </div>

              <div className="sb-form-group">
                <label className="sb-label">Confirm Password</label>
                <input
                  className="sb-input"
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Repeat new password"
                  value={confirm}
                  onChange={e => { setConfirm(e.target.value); setError(''); }}
                  required
                />
              </div>

              <button type="submit" className="btn-primary btn-full"
                disabled={loading}
                style={{ padding: '0.7rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
            <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>← Back to Sign In</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
