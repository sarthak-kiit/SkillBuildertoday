// pages/AdminAnalyticsPage.tsx
// US20 — Skill demand analytics    US22 — User engagement metrics
import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { getEngagementMetrics } from '../services/api';
import Footer from '../components/Footer';

interface SkillAnalyticsDTO {
  skillName: string;
  requestCount: number;
  sessionCount: number;
  mentorCount: number;
}

interface EngagementMetrics {
  totalUsers: number;
  activeUsersLast24h: number;
  activeUsersLast7d: number;
  activeUsersLast30d: number;
  totalSessions: number;
  completedSessions: number;
  cancelledSessions: number;
  sessionCompletionRate: number;
  avgSessionDurationMinutes: number;
  newUsersLast7d: number;
  newUsersLast30d: number;
}

type Period = 'all' | 'week' | 'month' | 'quarter';
type Tab = 'skills' | 'engagement';

const PERIODS: { label: string; value: Period }[] = [
  { label: 'All time',    value: 'all'     },
  { label: 'This week',   value: 'week'    },
  { label: 'This month',  value: 'month'   },
  { label: 'This quarter',value: 'quarter' },
];

export default function AdminAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('skills');

  // ── Skills tab state ──
  const [data,    setData]    = useState<SkillAnalyticsDTO[]>([]);
  const [period,  setPeriod]  = useState<Period>('all');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  // ── Engagement tab state ──
  const [engagement, setEngagement] = useState<EngagementMetrics | null>(null);
  const [engLoading, setEngLoading] = useState(false);
  const [engError,   setEngError]   = useState('');

  useEffect(() => { if (activeTab === 'skills') fetchAnalytics(period); }, [period, activeTab]);
  useEffect(() => { if (activeTab === 'engagement' && !engagement) fetchEngagement(); }, [activeTab]);

  const fetchAnalytics = async (p: Period) => {
    setLoading(true); setError('');
    try {
      const params = p !== 'all' ? `?period=${p}` : '';
      const res = await api.get(`/admin/analytics/skills${params}`);
      setData(res.data);
    } catch {
      setError('Failed to load analytics. Make sure you are logged in as admin.');
    } finally { setLoading(false); }
  };

  const fetchEngagement = async () => {
    setEngLoading(true); setEngError('');
    try {
      const res = await getEngagementMetrics();
      setEngagement(res);
    } catch {
      setEngError('Failed to load engagement metrics.');
    } finally { setEngLoading(false); }
  };

  const handleExport = async () => {
    try {
      const params = period !== 'all' ? `?period=${period}` : '';
      const res = await api.get(`/admin/analytics/skills/export${params}`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `skill-analytics-${period}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('CSV export failed. Please try again.');
    }
  };

  const maxRequest = data.length > 0 ? Math.max(...data.map(d => d.requestCount)) : 1;
  const totalRequests = data.reduce((s, d) => s + d.requestCount, 0);
  const totalSessions = data.reduce((s, d) => s + d.sessionCount, 0);

  return (
    <div className="sb-page" style={{ maxWidth: 900 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="sb-page-title">Admin Analytics</h1>
          <p className="sb-page-subtitle">Platform insights and user engagement</p>
        </div>
        {activeTab === 'skills' && (
          <button className="btn-primary" onClick={handleExport}>⬇ Export CSV</button>
        )}
        {activeTab === 'engagement' && (
          <button className="btn-ghost" onClick={fetchEngagement}>↻ Refresh</button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid var(--border)', paddingBottom: '2px' }}>
        {([['skills','📊 Skill Demand'],['engagement','📈 User Engagement']] as [Tab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
            border: 'none', cursor: 'pointer', fontWeight: activeTab === t ? 700 : 400,
            fontSize: '0.875rem', fontFamily: 'Inter,sans-serif',
            background: activeTab === t ? 'var(--primary)' : 'var(--bg-subtle)',
            color: activeTab === t ? '#fff' : 'var(--text-secondary)',
            marginBottom: '-2px', borderBottom: activeTab === t ? '2px solid var(--primary)' : '2px solid transparent',
          }}>{label}</button>
        ))}
      </div>

      {/* ── Skills tab ── */}
      {activeTab === 'skills' && (
        <>
          {/* Period pills */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            {PERIODS.map(p => (
              <button key={p.value} onClick={() => setPeriod(p.value)}
                className={`filter-pill${period === p.value ? ' active' : ''}`}>
                {p.label}
              </button>
            ))}
          </div>

          {/* Summary stats */}
          <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card"><div className="stat-icon">📊</div><div><div className="stat-value">{data.length}</div><div className="stat-label">Skills tracked</div></div></div>
            <div className="stat-card"><div className="stat-icon">📝</div><div><div className="stat-value">{totalRequests}</div><div className="stat-label">Total requests</div></div></div>
            <div className="stat-card"><div className="stat-icon">✅</div><div><div className="stat-value">{totalSessions}</div><div className="stat-label">Session tags</div></div></div>
          </div>

          {error && <div className="sb-alert sb-alert-error">{error}</div>}

          {loading ? (
            <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
          ) : (
            <div className="sb-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)' }}>
                    {['#', 'Skill', 'Demand', 'Requests', 'Sessions', 'Mentors'].map((h, i) => (
                      <th key={h} style={{ padding: '0.75rem 1rem', textAlign: i >= 3 ? 'right' : 'left',
                        color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.78rem',
                        textTransform: 'uppercase', letterSpacing: '0.3px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.length === 0 && (
                    <tr><td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>No skill data found for the selected period.</td></tr>
                  )}
                  {data.map((row, i) => {
                    const barPct = Math.round((row.requestCount / maxRequest) * 100);
                    return (
                      <tr key={row.skillName} style={{ borderBottom: '1px solid var(--border)',
                        background: i % 2 === 0 ? 'var(--bg-white)' : 'var(--bg-page)' }}>
                        <td style={{ padding: '0.75rem 1rem', color: 'var(--text-muted)', fontWeight: 500 }}>{i + 1}</td>
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{row.skillName}</td>
                        <td style={{ padding: '0.75rem 1rem', minWidth: 140 }}>
                          <div className="sb-progress-bar"><div className="sb-progress-fill" style={{ width: `${barPct}%` }} /></div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}><span className="sb-tag" style={{ margin: 0 }}>{row.requestCount}</span></td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right', color: 'var(--text-secondary)' }}>{row.sessionCount}</td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right', color: 'var(--text-secondary)' }}>{row.mentorCount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <strong>Requests</strong> = mentees who listed this skill. &nbsp;
            <strong>Sessions</strong> = completed sessions with this skill tag. &nbsp;
            <strong>Mentors</strong> = mentors offering this skill.
          </p>
        </>
      )}

      {/* ── Engagement tab (US22) ── */}
      {activeTab === 'engagement' && (
        <>
          {engError && <div className="sb-alert sb-alert-error">{engError}</div>}
          {engLoading ? (
            <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
          ) : engagement ? (
            <>
              <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
                <div className="stat-card"><div className="stat-icon">👥</div><div><div className="stat-value">{engagement.totalUsers}</div><div className="stat-label">Total users</div></div></div>
                <div className="stat-card"><div className="stat-icon">🟢</div><div><div className="stat-value">{engagement.activeUsersLast24h}</div><div className="stat-label">Active (24h)</div></div></div>
                <div className="stat-card"><div className="stat-icon">📅</div><div><div className="stat-value">{engagement.activeUsersLast7d}</div><div className="stat-label">Active (7d)</div></div></div>
                <div className="stat-card"><div className="stat-icon">📆</div><div><div className="stat-value">{engagement.activeUsersLast30d}</div><div className="stat-label">Active (30d)</div></div></div>
              </div>
              <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
                <div className="stat-card"><div className="stat-icon">🎓</div><div><div className="stat-value">{engagement.completedSessions}</div><div className="stat-label">Completed sessions</div></div></div>
                <div className="stat-card"><div className="stat-icon">✅</div><div><div className="stat-value">{engagement.sessionCompletionRate}%</div><div className="stat-label">Completion rate</div></div></div>
                <div className="stat-card"><div className="stat-icon">⏱</div><div><div className="stat-value">{engagement.avgSessionDurationMinutes} min</div><div className="stat-label">Avg duration</div></div></div>
              </div>
              <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
                <div className="stat-card"><div className="stat-icon">🆕</div><div><div className="stat-value">{engagement.newUsersLast7d}</div><div className="stat-label">New users (7d)</div></div></div>
                <div className="stat-card"><div className="stat-icon">📈</div><div><div className="stat-value">{engagement.newUsersLast30d}</div><div className="stat-label">New users (30d)</div></div></div>
                <div className="stat-card"><div className="stat-icon">🚫</div><div><div className="stat-value">{engagement.cancelledSessions}</div><div className="stat-label">Cancelled sessions</div></div></div>
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No engagement data available.</div>
          )}
        </>
      )}

      <Footer />
    </div>
  );
}
