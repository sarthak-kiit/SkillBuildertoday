// pages/AdminUsersPage.tsx — Admin user management (deactivate / reactivate / delete)
import React, { useEffect, useState } from 'react';
import { getAllUsers, deactivateUser, reactivateUser, deleteUser } from '../services/api';
import Footer from '../components/Footer';

interface UserAdminDTO {
  id: number;
  fullName: string;
  email: string;
  role: string;
  active: boolean;
  emailVerified: boolean;
  createdAt: string;
}

type RoleFilter = 'ALL' | 'MENTOR' | 'MENTEE' | 'ADMIN';

export default function AdminUsersPage() {
  const [users,      setUsers]      = useState<UserAdminDTO[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [confirmDel, setConfirmDel] = useState<UserAdminDTO | null>(null);
  const [search,     setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [toast,      setToast]      = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true); setError('');
    try { setUsers(await getAllUsers()); }
    catch { setError('Failed to load users.'); }
    finally { setLoading(false); }
  };

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleToggleActive = async (u: UserAdminDTO) => {
    try {
      const updated = u.active ? await deactivateUser(u.id) : await reactivateUser(u.id);
      setUsers(prev => prev.map(x => x.id === u.id ? updated : x));
      showToast(`${updated.fullName} ${updated.active ? 'reactivated' : 'deactivated'}.`);
    } catch { showToast('Action failed. Please try again.'); }
  };

  const handleDelete = async (u: UserAdminDTO) => {
    try {
      await deleteUser(u.id);
      setUsers(prev => prev.filter(x => x.id !== u.id));
      setConfirmDel(null);
      showToast(`${u.fullName} deleted permanently.`);
    } catch { showToast('Delete failed.'); setConfirmDel(null); }
  };

  const filtered = users.filter(u => {
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const ROLE_BADGE: Record<string, string> = {
    MENTOR: '#7c3aed', MENTEE: '#2563eb', ADMIN: '#dc2626',
  };

  return (
    <div className="sb-page" style={{ maxWidth: 1000 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="sb-page-title">User Management</h1>
          <p className="sb-page-subtitle">View, deactivate, or remove platform accounts</p>
        </div>
        <button className="btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="sb-input" placeholder="Search name or email…" value={search}
          onChange={e => setSearch(e.target.value)} style={{ maxWidth: 280, marginBottom: 0 }} />
        {(['ALL','MENTOR','MENTEE','ADMIN'] as RoleFilter[]).map(r => (
          <button key={r} onClick={() => setRoleFilter(r)}
            className={`filter-pill${roleFilter === r ? ' active' : ''}`}>
            {r === 'ALL' ? 'All roles' : r}
          </button>
        ))}
      </div>

      {error && <div className="sb-alert sb-alert-error">{error}</div>}

      {loading ? (
        <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
      ) : (
        <div className="sb-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)' }}>
                {['Name', 'Email', 'Role', 'Status', 'Verified', 'Joined', 'Actions'].map((h, i) => (
                  <th key={h} style={{ padding: '0.75rem 1rem', textAlign: i >= 5 ? 'right' : 'left',
                    color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.78rem',
                    textTransform: 'uppercase', letterSpacing: '0.3px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No users match the current filter.
                </td></tr>
              )}
              {filtered.map((u, i) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)',
                  background: i % 2 === 0 ? 'var(--bg-white)' : 'var(--bg-page)' }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{u.fullName}</td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{u.email}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ background: ROLE_BADGE[u.role] ?? '#6b7280', color: '#fff',
                      borderRadius: 999, padding: '2px 10px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {u.role}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span style={{ background: u.active ? '#dcfce7' : '#fee2e2',
                      color: u.active ? '#166534' : '#991b1b',
                      borderRadius: 999, padding: '2px 10px', fontSize: '0.72rem', fontWeight: 700 }}>
                      {u.active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    {u.emailVerified ? '✅' : '⏳'}
                  </td>
                  <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                      <button onClick={() => handleToggleActive(u)}
                        className={u.active ? 'btn-ghost btn-sm' : 'btn-primary btn-sm'}
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.75rem' }}>
                        {u.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                      <button onClick={() => setConfirmDel(u)}
                        className="btn-danger btn-sm"
                        style={{ fontSize: '0.75rem', padding: '0.3rem 0.75rem' }}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Showing {filtered.length} of {users.length} users
      </p>

      {/* Delete confirm modal */}
      {confirmDel && (
        <div className="sb-overlay" onClick={() => setConfirmDel(null)}>
          <div className="sb-modal" onClick={e => e.stopPropagation()}>
            <h3 className="sb-modal-title" style={{ color: 'var(--danger)' }}>Delete Account</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Permanently delete <strong>{confirmDel.fullName}</strong> ({confirmDel.email})?
              This cannot be undone and will cascade-delete all related data.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn-ghost" onClick={() => setConfirmDel(null)} style={{ flex: 1 }}>Cancel</button>
              <button className="btn-danger" onClick={() => handleDelete(confirmDel)} style={{ flex: 1 }}>
                Yes, delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', background: 'var(--text-primary)',
          color: '#fff', borderRadius: 'var(--radius-md)', padding: '0.75rem 1.25rem',
          fontSize: '0.875rem', boxShadow: 'var(--shadow-lg)', zIndex: 9999 }}>
          {toast}
        </div>
      )}
      <Footer />
    </div>
  );
}
