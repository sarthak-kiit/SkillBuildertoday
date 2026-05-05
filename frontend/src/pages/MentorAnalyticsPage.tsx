// pages/MentorAnalyticsPage.tsx — Mentor analytics: session stats + rating breakdown
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getSessionsForUser, getReviewsForMentor, getMentorByUserId } from '../services/api';
import { SessionDTO, ReviewDTO } from '../types';
import Footer from '../components/Footer';

function Stars({ rating }: { rating: number }) {
  return (
    <span>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= rating ? 'var(--gold)' : '#d1d5db', fontSize: '1rem' }}>★</span>
      ))}
    </span>
  );
}

function SubRatingBar({ label, value }: { label: string; value: number | undefined }) {
  const v = value ?? 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', width: 110, flexShrink: 0 }}>{label}</span>
      <div className="sb-progress-bar" style={{ flex: 1 }}>
        <div className="sb-progress-fill" style={{ width: `${(v / 5) * 100}%` }} />
      </div>
      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', width: 28, flexShrink: 0 }}>
        {v > 0 ? v.toFixed(1) : '—'}
      </span>
    </div>
  );
}

export default function MentorAnalyticsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [reviews,  setReviews]  = useState<ReviewDTO[]>([]);
  const [profile,  setProfile]  = useState<any>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      getSessionsForUser(user.userId),
      getReviewsForMentor(user.userId),
      getMentorByUserId(user.userId),
    ]).then(([s, r, p]) => {
      setSessions(s);
      setReviews(r);
      setProfile(p);
    }).catch(() => setError('Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, [user]);

  // Session breakdown
  const sessTotal     = sessions.length;
  const sessCompleted = sessions.filter(s => s.status === 'COMPLETED').length;
  const sessPending   = sessions.filter(s => s.status === 'PENDING').length;
  const sessConfirmed = sessions.filter(s => s.status === 'CONFIRMED').length;
  const sessCancelled = sessions.filter(s => s.status === 'CANCELLED').length;
  const completionRate = (sessCompleted + sessCancelled) > 0
    ? ((sessCompleted / (sessCompleted + sessCancelled)) * 100).toFixed(1)
    : '0';

  const totalMins = sessions
    .filter(s => s.status === 'COMPLETED' && s.durationMinutes)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const avgDuration = sessCompleted > 0 ? (totalMins / sessCompleted).toFixed(0) : '0';

  // Unique mentees
  const uniqueMenteeIds = new Set(sessions.map(s => s.menteeId));
  const uniqueMentees   = uniqueMenteeIds.size;

  // Review breakdown
  const reviewTotal  = reviews.length;
  const avgRating    = reviewTotal === 0 ? 0 : reviews.reduce((s, r) => s + r.rating, 0) / reviewTotal;
  const reviewsWithSubs = reviews.filter(r => r.knowledgeRating != null);
  const avgKnowledge    = reviewsWithSubs.length === 0 ? 0 : reviewsWithSubs.reduce((s, r) => s + (r.knowledgeRating ?? 0), 0) / reviewsWithSubs.length;
  const avgComm         = reviewsWithSubs.length === 0 ? 0 : reviewsWithSubs.reduce((s, r) => s + (r.communicationRating ?? 0), 0) / reviewsWithSubs.length;
  const avgHelp         = reviewsWithSubs.length === 0 ? 0 : reviewsWithSubs.reduce((s, r) => s + (r.helpfulnessRating ?? 0), 0) / reviewsWithSubs.length;
  const starCounts      = [5,4,3,2,1].map(star => ({ star, count: reviews.filter(r => r.rating === star).length }));

  // Monthly sessions (last 6 months)
  const monthlyData: { label: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const y = d.getFullYear(); const m = d.getMonth();
    const label = d.toLocaleString('default', { month: 'short', year: '2-digit' });
    const count = sessions.filter(s => {
      const sd = new Date(s.scheduledAt);
      return sd.getFullYear() === y && sd.getMonth() === m && s.status === 'COMPLETED';
    }).length;
    monthlyData.push({ label, count });
  }
  const maxMonthly = Math.max(...monthlyData.map(m => m.count), 1);

  // Recurring mentees
  const menteeSessionMap: Record<number, number> = {};
  sessions.filter(s => s.status === 'COMPLETED').forEach(s => {
    menteeSessionMap[s.menteeId] = (menteeSessionMap[s.menteeId] ?? 0) + 1;
  });
  const topMentees = sessions
    .filter(s => s.status === 'COMPLETED')
    .reduce<Record<number, { name: string; count: number }>>((acc, s) => {
      if (!acc[s.menteeId]) acc[s.menteeId] = { name: s.menteeName, count: 0 };
      acc[s.menteeId].count++;
      return acc;
    }, {});
  const topMenteeList = Object.values(topMentees).sort((a, b) => b.count - a.count).slice(0, 5);

  return (
    <div className="sb-page" style={{ maxWidth: 900 }}>
      <h1 className="sb-page-title">My Analytics</h1>
      <p className="sb-page-subtitle">Performance insights and session statistics</p>

      {error && <div className="sb-alert sb-alert-error">{error}</div>}

      {loading ? (
        <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card"><div className="stat-icon">🎓</div><div><div className="stat-value">{sessCompleted}</div><div className="stat-label">Sessions completed</div></div></div>
            <div className="stat-card"><div className="stat-icon">👥</div><div><div className="stat-value">{uniqueMentees}</div><div className="stat-label">Unique mentees</div></div></div>
            <div className="stat-card"><div className="stat-icon">⭐</div><div><div className="stat-value">{reviewTotal > 0 ? avgRating.toFixed(1) : '—'}</div><div className="stat-label">Avg rating</div></div></div>
            <div className="stat-card"><div className="stat-icon">⏱</div><div><div className="stat-value">{avgDuration} min</div><div className="stat-label">Avg duration</div></div></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
            {/* Session status breakdown */}
            <div className="sb-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Session Breakdown
              </h3>
              {[
                { label: 'Completed', count: sessCompleted, color: '#16a34a' },
                { label: 'Confirmed', count: sessConfirmed, color: '#2563eb' },
                { label: 'Pending',   count: sessPending,   color: '#d97706' },
                { label: 'Cancelled', count: sessCancelled, color: '#dc2626' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{row.label}</span>
                  <span style={{ fontWeight: 700, color: row.color }}>{row.count}</span>
                </div>
              ))}
              <div style={{ borderTop: '1px solid var(--border)', marginTop: '0.5rem', paddingTop: '0.5rem',
                display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Completion rate</span>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{completionRate}%</span>
              </div>
            </div>

            {/* Rating sub-breakdown */}
            <div className="sb-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Rating Breakdown
              </h3>
              {reviewTotal === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No reviews yet.</p>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{avgRating.toFixed(1)}</span>
                    <div>
                      <Stars rating={Math.round(avgRating)} />
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{reviewTotal} reviews</div>
                    </div>
                  </div>
                  {starCounts.map(sc => (
                    <div key={sc.star} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: 24 }}>{sc.star}★</span>
                      <div className="sb-progress-bar" style={{ flex: 1 }}>
                        <div className="sb-progress-fill" style={{ width: `${reviewTotal ? (sc.count / reviewTotal) * 100 : 0}%` }} />
                      </div>
                      <span style={{ fontSize: '0.75rem', width: 16, color: 'var(--text-muted)' }}>{sc.count}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* Sub-rating breakdown (Knowledge/Communication/Helpfulness) */}
          {reviewsWithSubs.length > 0 && (
            <div className="sb-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Detailed Rating Breakdown ({reviewsWithSubs.length} reviews)
              </h3>
              <SubRatingBar label="Knowledge" value={avgKnowledge} />
              <SubRatingBar label="Communication" value={avgComm} />
              <SubRatingBar label="Helpfulness" value={avgHelp} />
            </div>
          )}

          {/* Monthly sessions chart */}
          <div className="sb-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-primary)' }}>
              Completed Sessions (last 6 months)
            </h3>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', height: 120 }}>
              {monthlyData.map(m => (
                <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)' }}>{m.count > 0 ? m.count : ''}</span>
                  <div style={{
                    width: '100%', background: 'var(--primary)',
                    height: `${Math.max((m.count / maxMonthly) * 80, m.count > 0 ? 6 : 0)}px`,
                    borderRadius: '4px 4px 0 0', opacity: 0.85,
                    minHeight: m.count > 0 ? 6 : 0,
                  }} />
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center' }}>{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top mentees */}
          {topMenteeList.length > 0 && (
            <div className="sb-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Most Active Mentees
              </h3>
              {topMenteeList.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.5rem 0', borderBottom: i < topMenteeList.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: i === 0 ? 700 : 400 }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} {m.name}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{m.count} session{m.count !== 1 ? 's' : ''}</span>
                </div>
              ))}
            </div>
          )}

          {/* Profile badge */}
          {profile && (
            <div className="sb-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>
                Profile Stats
              </h3>
              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{profile.totalSessions}</div><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Profile sessions</div></div>
                <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{profile.totalReviews}</div><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total reviews</div></div>
                <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{profile.averageRating.toFixed(1)}</div><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Profile rating</div></div>
                <div><div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{profile.skills?.length ?? 0}</div><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Skills listed</div></div>
              </div>
            </div>
          )}
        </>
      )}
      <Footer />
    </div>
  );
}
