// components/Footer.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const links: { label: string; path: string }[] = user
    ? user.role === 'MENTEE'
      ? [
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Browse Mentors', path: '/mentors' },
          { label: 'My Sessions', path: '/sessions' },
          { label: 'Favourites', path: '/favorites' },
          { label: 'My Progress', path: '/progress' },
        ]
      : user.role === 'MENTOR'
      ? [
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'My Sessions', path: '/sessions' },
          { label: 'Build Profile', path: '/profile/build' },
          { label: 'My Reviews', path: '/mentor/reviews' },
        ]
      : [
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Analytics', path: '/admin/analytics' },
        ]
    : [];

  return (
    <footer className="sb-footer">
      <div className="sb-footer-grid">
        <div>
          <div className="sb-footer-brand">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            SkillBuilder
          </div>
          <p style={{ fontSize: '0.8rem', lineHeight: 1.7 }}>
            India's premier mentoring platform — connecting talent with industry experts.
          </p>
        </div>

        {links.length > 0 && (
          <div>
            <div className="sb-footer-heading">Navigation</div>
            {links.map(l => (
              <div key={l.label} className="sb-footer-link" onClick={() => navigate(l.path)}>
                {l.label}
              </div>
            ))}
          </div>
        )}

        <div>
          <div className="sb-footer-heading">Support</div>
          <div className="sb-footer-link">support@skillbuilder.com</div>
          <div className="sb-footer-link">+91 98765 43210</div>
          <div className="sb-footer-link">Bengaluru, India</div>
        </div>

        <div>
          <div className="sb-footer-heading">Legal</div>
          <div className="sb-footer-link">Privacy Policy</div>
          <div className="sb-footer-link">Terms of Service</div>
          <div className="sb-footer-link">Cookie Policy</div>
        </div>
      </div>
      <div className="sb-footer-bottom">
        <span>© 2026 SkillBuilder — Mentoring Platform</span>
        <span style={{ fontSize: '0.78rem', opacity: 0.7 }}>Built with ♥ for better careers</span>
      </div>
    </footer>
  );
}
