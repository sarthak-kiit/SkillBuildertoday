import React, { useContext, useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../App';
import { getNotifications, markNotificationRead, markAllNotificationsRead, updateProfileImage } from '../services/api';
import { NotificationDTO } from '../types';

function NotificationBell({ userId }: { userId: number }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  const load = () => {
    setLoading(true);
    getNotifications(userId).then((data: any) => setNotifications(data)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000); // poll every 30 seconds
    return () => clearInterval(interval);
  }, [userId]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleOpen = () => { setOpen(o => !o); if (!open) load(); };

  const handleRead = async (id: number) => {
    await markNotificationRead(id).catch(() => {});
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead(userId).catch(() => {});
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const NOTIF_ICONS: Record<string, string> = {
    SESSION_BOOKED: '📅', SESSION_CONFIRMED: '✅', SESSION_REJECTED: '❌',
    SESSION_CANCELLED: '🚫', SESSION_RESCHEDULED: '🔄', REVIEW_RECEIVED: '⭐',
    REVIEW_RESPONSE: '💬',
  };

  return (
    <div ref={ref} className="sb-profile-menu" style={{ position: 'relative' }}>
      <button className="sb-notif-btn" onClick={handleOpen} title="Notifications">
        🔔
        {unreadCount > 0 && (
          <span className="sb-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="sb-notif-dropdown" style={{ right: 0, left: 'auto' }}>
          <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Notifications</span>
            {unreadCount > 0 && (
              <button onClick={handleReadAll} style={{ fontSize: '0.72rem', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Inter,sans-serif' }}>
                Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading…</div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No notifications yet</div>
            ) : (
              notifications.slice(0, 15).map(n => (
                <div key={n.id} className="sb-notif-dropdown-item" onClick={() => handleRead(n.id)}
                  style={{ background: n.read ? 'transparent' : 'var(--primary-light)' }}>
                  <div className={`sb-notif-dot ${n.read ? 'read' : ''}`} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                      <span style={{ marginRight: '0.35rem' }}>{NOTIF_ICONS[n.type] || '📢'}</span>
                      {n.message}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {new Date(n.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const initials = user!.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset so picking the same file again still triggers onChange
    e.target.value = '';
    setUploading(true);
    try {
      // Resize & compress to 96×96 JPEG 60% — produces ~4–8 KB base64, well under any server limit
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          const MAX = 96;
          const scale = Math.min(MAX / img.width, MAX / img.height, 1);
          const canvas = document.createElement('canvas');
          canvas.width  = Math.round(img.width  * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Image load failed')); };
        img.src = objectUrl;
      });
      await updateProfileImage(user!.userId, dataUrl);
      updateUser({ profileImageUrl: dataUrl });
    } catch (err) {
      console.error('Profile photo upload failed:', err);
      alert('Photo upload failed. Please try again.');
    }
    setUploading(false);
  };

  return (
    <div ref={ref} className="sb-profile-menu">
      {/* File input lives outside the dropdown so it stays mounted when dropdown closes */}
      <input type="file" accept="image/*" ref={fileRef} style={{ display: 'none' }} onChange={handleImageChange} />

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }} onClick={() => setOpen(o => !o)}>
        {user!.profileImageUrl ? (
          <img src={user!.profileImageUrl} alt={user!.fullName.charAt(0)}
            style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(96,165,250,0.5)', flexShrink: 0 }} />
        ) : (
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(96,165,250,0.2)', color: '#93c5fd', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 700, flexShrink: 0, border: '1.5px solid rgba(96,165,250,0.4)' }}>
            {initials}
          </div>
        )}
        <span style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.85)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user!.fullName.split(' ')[0]}
        </span>
        <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem' }}>▾</span>
      </div>

      {open && (
        <div className="sb-profile-dropdown">
          <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.6rem', alignItems: 'center', background: 'var(--bg-subtle)' }}>
            {user!.profileImageUrl ? (
              <img src={user!.profileImageUrl} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem' }}>{initials}</div>
            )}
            <div>
              <div style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user!.fullName}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{user!.role}</div>
            </div>
          </div>
          <div className="sb-profile-dropdown-item" onClick={() => { setOpen(false); fileRef.current?.click(); }}>
            <span>📷</span> {uploading ? 'Uploading…' : 'Change Photo'}
          </div>
          <div className="sb-profile-dropdown-item" onClick={() => { navigate(user!.role === 'MENTOR' ? '/profile/build' : '/profile/mentee'); setOpen(false); }}>
            <span>👤</span> View Profile
          </div>
          <div className="sb-profile-dropdown-item" style={{ color: 'var(--danger)' }} onClick={() => { logout(); navigate('/login'); }}>
            <span>🚪</span> Sign Out
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const { dark, toggle } = useContext(ThemeContext);
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <nav className="sb-navbar">
      <span className="sb-brand" onClick={() => navigate('/dashboard')}>
        <span style={{ width: 28, height: 28, borderRadius: '8px', background: 'rgba(96,165,250,0.18)', border: '1px solid rgba(96,165,250,0.35)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
        </span>
        Skill<span className="sb-brand-dot">Builder</span>
      </span>

      <div className="sb-nav-links">
        <NavLink to="/dashboard" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
        {user.role === 'MENTEE' && <NavLink to="/mentors" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Browse Mentors</NavLink>}
        {user.role !== 'ADMIN' && <NavLink to="/sessions" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>{user.role === 'MENTOR' ? 'My Sessions' : 'Sessions'}</NavLink>}
        {user.role === 'MENTEE' && <NavLink to="/favorites" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Favourites</NavLink>}
        {user.role === 'MENTEE' && <NavLink to="/profile/mentee" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>My Profile</NavLink>}
        {user.role === 'MENTEE' && <NavLink to="/progress" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>My Progress</NavLink>}
        {user.role === 'MENTOR' && <NavLink to="/profile/build" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Build Profile</NavLink>}
        {user.role === 'MENTOR' && <NavLink to="/mentor/reviews" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>My Reviews</NavLink>}
        {user.role === 'MENTOR' && <NavLink to="/mentor/analytics" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Analytics</NavLink>}
        {user.role === 'ADMIN'  && <NavLink to="/admin/analytics" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Analytics</NavLink>}
        {user.role === 'ADMIN'  && <NavLink to="/admin/users" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Users</NavLink>}
        {user.role === 'ADMIN'  && <NavLink to="/admin/feedback" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Feedback</NavLink>}
        {user.role !== 'ADMIN'  && <NavLink to="/feedback" className={({ isActive }) => `sb-nav-link${isActive ? ' active' : ''}`}>Feedback</NavLink>}
      </div>

      <div className="sb-navbar-right">
        {/* Dark/Light toggle */}
        <button className="sb-theme-btn" onClick={toggle} title={dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          {dark ? '☀️' : '🌙'}
        </button>

        {/* Notifications */}
        {(user.role === 'MENTOR' || user.role === 'MENTEE') && (
          <NotificationBell userId={user.userId} />
        )}

        {/* Profile photo + menu */}
        <ProfileMenu />
      </div>
    </nav>
  );
}
