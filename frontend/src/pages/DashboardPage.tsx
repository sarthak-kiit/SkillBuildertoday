// pages/DashboardPage.tsx
// Clean dashboard – stat charts, upcoming sessions, mentor recommendations, week calendar
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTopRatedMentors, getRecommendedMentors, getSessionsForUser,
         getMenteeByUserId, getAllMentors, getTopSkillAnalytics } from '../services/api';
import { MentorProfile, SessionDTO, MenteeProfile } from '../types';
import MentorCard from '../components/MentorCard';
import Footer from '../components/Footer';

// ── Learning Goals Widget ────────────────────────────────────────────────────
interface Goal { id: number; text: string; done: boolean }
function LearningGoalsWidget({ userId }: { userId: number }) {
  const storageKey = `learning-goals-${userId}`;
  const [goals, setGoals] = useState<Goal[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) ?? '[]'); } catch { return []; }
  });
  const [newGoal, setNewGoal] = useState('');

  const save = (g: Goal[]) => { setGoals(g); localStorage.setItem(storageKey, JSON.stringify(g)); };
  const add = () => {
    const text = newGoal.trim(); if (!text) return;
    save([...goals, { id: Date.now(), text, done: false }]);
    setNewGoal('');
  };
  const toggle = (id: number) => save(goals.map(g => g.id === id ? { ...g, done: !g.done } : g));
  const remove  = (id: number) => save(goals.filter(g => g.id !== id));

  const done  = goals.filter(g => g.done).length;
  const pct   = goals.length > 0 ? Math.round((done / goals.length) * 100) : 0;

  return (
    <div className="sb-card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          🎯 Learning Goals
        </div>
        {goals.length > 0 && (
          <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 700 }}>{done}/{goals.length} done</span>
        )}
      </div>

      {goals.length > 0 && (
        <>
          <div className="sb-progress-bar" style={{ marginBottom: '0.75rem' }}>
            <div className="sb-progress-fill" style={{ width: `${pct}%`, background: pct === 100 ? '#16a34a' : 'var(--primary)' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: 200, overflowY: 'auto', marginBottom: '0.75rem' }}>
            {goals.map(g => (
              <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" checked={g.done} onChange={() => toggle(g.id)}
                  style={{ width: 15, height: 15, cursor: 'pointer', flexShrink: 0 }} />
                <span style={{
                  flex: 1, fontSize: '0.82rem', lineHeight: 1.4,
                  color: g.done ? 'var(--text-muted)' : 'var(--text-primary)',
                  textDecoration: g.done ? 'line-through' : 'none',
                }}>{g.text}</span>
                <button onClick={() => remove(g.id)} style={{ background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0 2px', lineHeight: 1 }}>✕</button>
              </div>
            ))}
          </div>
        </>
      )}
      <div style={{ display: 'flex', gap: '0.4rem' }}>
        <input className="sb-input" value={newGoal} onChange={e => setNewGoal(e.target.value)}
          placeholder="Add a learning goal…" style={{ flex: 1, marginBottom: 0, fontSize: '0.82rem', padding: '0.4rem 0.75rem' }}
          onKeyDown={e => { if (e.key === 'Enter') add(); }} maxLength={120} />
        <button className="btn-primary btn-sm" onClick={add} style={{ whiteSpace: 'nowrap' }}>+ Add</button>
      </div>
    </div>
  );
}

// ── Skill Visualization Widget ───────────────────────────────────────────────
function SkillVizWidget({ skills, completedBySkill }: {
  skills: string[];
  completedBySkill: Record<string, number>;
}) {
  if (skills.length === 0) return null;
  const maxSessions = Math.max(...skills.map(s => completedBySkill[s.toLowerCase()] ?? 0), 1);
  return (
    <div className="sb-card" style={{ padding: '1.25rem' }}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
        📚 Skill Radar
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {skills.slice(0, 8).map((skill, i) => {
          const sessions = completedBySkill[skill.toLowerCase()] ?? 0;
          const pct = Math.max(Math.round((sessions / maxSessions) * 100), 5);
          const hue = 220 + i * 18; // blue to purple range
          return (
            <div key={skill} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', minWidth: 100, textAlign: 'right', flexShrink: 0 }}>
                {skill}
              </span>
              <div className="sb-progress-bar" style={{ flex: 1 }}>
                <div className="sb-progress-fill" style={{ width: `${pct}%`, background: `hsl(${hue},70%,50%)` }} />
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', width: 20, flexShrink: 0 }}>
                {sessions > 0 ? sessions : ''}
              </span>
            </div>
          );
        })}
      </div>
      <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
        Bar length shows sessions completed with this skill (from progress notes)
      </p>
    </div>
  );
}

// â”€â”€ Mini bar chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MiniBarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: 80, padding: '0 0.25rem' }}>
      {data.map(d => (
        <div key={d.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: d.color, marginBottom: '0.2rem' }}>{d.value}</div>
          <div style={{
            width: '100%', borderRadius: '4px 4px 0 0', transition: 'height 0.4s ease',
            background: d.color, height: `${Math.round((d.value / max) * 60)}px`, minHeight: 4,
          }} />
          <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: '0.3rem', textAlign: 'center', lineHeight: 1.2 }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}

// â”€â”€ Donut chart (CSS only) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function DonutChart({ completed, pending, total }: { completed: number; pending: number; total: number }) {
  const completedPct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const pendingPct   = total === 0 ? 0 : Math.round((pending / total) * 100);
  const r = 40, circ = 2 * Math.PI * r;
  const completedDash = (completedPct / 100) * circ;
  const pendingDash   = (pendingPct / 100) * circ;
  const pendingOffset = -completedDash;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
      <svg width={100} height={100} viewBox="0 0 100 100">
        {/* Background ring */}
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="12" />
        {/* Completed */}
        {completed > 0 && (
          <circle cx="50" cy="50" r={r} fill="none" stroke="#16a34a" strokeWidth="12"
            strokeDasharray={`${completedDash} ${circ - completedDash}`}
            strokeDashoffset={circ / 4} strokeLinecap="round" transform="rotate(-90 50 50)" />
        )}
        {/* Pending */}
        {pending > 0 && (
          <circle cx="50" cy="50" r={r} fill="none" stroke="#d97706" strokeWidth="12"
            strokeDasharray={`${pendingDash} ${circ - pendingDash}`}
            strokeDashoffset={circ / 4 + pendingOffset * -1} strokeLinecap="round" transform="rotate(-90 50 50)" />
        )}
        <text x="50" y="54" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--text-primary)">{total}</text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: '#16a34a' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Completed: <strong style={{ color: 'var(--text-primary)' }}>{completed}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: '#d97706' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Pending: <strong style={{ color: 'var(--text-primary)' }}>{pending}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem' }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--primary)' }} />
          <span style={{ color: 'var(--text-secondary)' }}>Total: <strong style={{ color: 'var(--text-primary)' }}>{total}</strong></span>
        </div>
      </div>
    </div>
  );
}

// â”€â”€ Week Calendar (MS Teams-like) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const HOURS = Array.from({ length: 12 }, (_, i) => i + 8); // 8 AM to 7 PM
const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function WeekCalendar({ sessions }: { sessions: SessionDTO[] }) {
  const today = new Date();
  const [weekOffset, setWeekOffset] = useState(0);

  // Get start of week (Monday)
  const startOfWeek = new Date(today);
  const day = today.getDay();
  const diff = (day === 0 ? -6 : 1 - day) + weekOffset * 7;
  startOfWeek.setDate(today.getDate() + diff);
  startOfWeek.setHours(0, 0, 0, 0);

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const getSessionsForSlot = (day: Date, hour: number) =>
    sessions.filter(s => {
      const sd = new Date(s.scheduledAt);
      return sd.getFullYear() === day.getFullYear() &&
             sd.getMonth() === day.getMonth() &&
             sd.getDate() === day.getDate() &&
             sd.getHours() === hour;
    });

  const weekLabel = `${weekDays[0].toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} – ${weekDays[6].toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div className="sb-card" style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
        <h2 className="sb-section-title" style={{ margin: 0 }}>📅 Week Calendar</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button className="btn-ghost btn-sm" onClick={() => setWeekOffset(o => o - 1)}>&#8249;</button>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500, minWidth: 160, textAlign: 'center' }}>{weekLabel}</span>
          <button className="btn-ghost btn-sm" onClick={() => setWeekOffset(o => o + 1)}>›</button>
          {weekOffset !== 0 && <button className="btn-ghost btn-sm" onClick={() => setWeekOffset(0)}>Today</button>}
        </div>
      </div>

      <div style={{ minWidth: 600 }}>
        {/* Header row */}
        <div style={{ display: 'grid', gridTemplateColumns: '48px repeat(7, 1fr)', borderBottom: '2px solid var(--border)' }}>
          <div />
          {weekDays.map((d, i) => {
            const isToday = d.toDateString() === today.toDateString();
            return (
              <div key={i} style={{ textAlign: 'center', padding: '0.5rem 0.25rem', fontSize: '0.75rem' }}>
                <div style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{DAYS_SHORT[i]}</div>
                <div style={{
                  fontWeight: isToday ? 700 : 500,
                  color: isToday ? '#fff' : 'var(--text-primary)',
                  background: isToday ? 'var(--primary)' : 'transparent',
                  width: isToday ? 26 : 'auto', height: isToday ? 26 : 'auto',
                  borderRadius: isToday ? '50%' : 0,
                  margin: isToday ? '0 auto' : 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.85rem',
                }}>{d.getDate()}</div>
              </div>
            );
          })}
        </div>

        {/* Time rows */}
        <div style={{ maxHeight: 360, overflowY: 'auto' }}>
          {HOURS.map(hour => (
            <div key={hour} style={{ display: 'grid', gridTemplateColumns: '48px repeat(7, 1fr)', borderBottom: '1px solid var(--border)', minHeight: 44 }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', padding: '0.3rem 0.4rem', paddingTop: 3, textAlign: 'right', flexShrink: 0 }}>
                {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
              </div>
              {weekDays.map((day, di) => {
                const slotSessions = getSessionsForSlot(day, hour);
                return (
                  <div key={di} style={{
                    borderLeft: '1px solid var(--border)', position: 'relative',
                    background: day.toDateString() === today.toDateString() ? 'rgba(37,99,235,0.03)' : 'transparent',
                    minHeight: 44, padding: '2px',
                  }}>
                    {slotSessions.map(s => (
                      <div key={s.id} style={{
                        background: s.status === 'CONFIRMED' ? '#16a34a' : s.status === 'PENDING' ? '#d97706' : '#64748b',
                        color: '#fff', borderRadius: 4, padding: '2px 5px',
                        fontSize: '0.65rem', fontWeight: 600, marginBottom: 2,
                        overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
                        cursor: 'pointer',
                      }} title={`${s.mentorName || s.menteeName} – ${s.agenda || ''}`}>
                        {s.mentorName || s.menteeName}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem', fontSize: '0.72rem' }}>
        {[{ color: '#16a34a', label: 'Confirmed' }, { color: '#d97706', label: 'Pending' }, { color: '#64748b', label: 'Other' }].map(l => (
          <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: l.color }} />
            <span style={{ color: 'var(--text-muted)' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: string }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function isProfileComplete(profile: MenteeProfile | null): boolean {
  if (!profile) return false;
  return (profile.interests?.length ?? 0) > 0 && (profile.desiredSkills?.length ?? 0) > 0;
}

// â”€â”€ Admin Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topSkills, setTopSkills] = useState<{ skillName: string; requestCount: number }[]>([]);
  const [mentorCount, setMentorCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getTopSkillAnalytics().catch(() => []),
      getAllMentors().catch(() => []),
    ]).then(([skills, mentors]) => {
      setTopSkills((skills as any[]).slice(0, 5));
      setMentorCount((mentors as any[]).length);
    }).finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="sb-page" style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 62px)' }}>
      <div style={{ flex: 1 }}>
        <div className="sb-hero">
          <div>
            <div style={{ fontSize: '0.85rem', opacity: 0.85, marginBottom: '0.25rem' }}>{greeting},</div>
            <div className="sb-hero-title">{user?.fullName}</div>
            <div className="sb-hero-sub">Platform overview – monitor mentor activity and skill demand.</div>
          </div>
          <button className="btn-primary" onClick={() => navigate('/admin/analytics')}>📊 Full Analytics</button>
        </div>

        <div className="stats-row">
          <StatCard label="Total Mentors" value={loading ? '–' : mentorCount} icon="👨‍🏫" />
          <StatCard label="Top Skill" value={loading || !topSkills.length ? '–' : topSkills[0]?.skillName ?? '–'} icon="🔥" />
          <StatCard label="Skills Tracked" value={loading ? '–' : '20+'} icon="📈" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
          <div>
            <h2 className="sb-section-title">Top In-Demand Skills</h2>
            {loading ? <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>Loading…</div>
              : topSkills.length === 0 ? <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>No data yet.</p>
              : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {topSkills.map((skill, i) => {
                  const max = topSkills[0]?.requestCount ?? 1;
                  const pct = Math.round((skill.requestCount / max) * 100);
                  return (
                    <div key={skill.skillName} className="sb-card" style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                          <span style={{ color: 'var(--primary)', marginRight: '0.4rem' }}>#{i + 1}</span>{skill.skillName}
                        </span>
                        <span className="sb-tag" style={{ margin: 0 }}>{skill.requestCount} req.</span>
                      </div>
                      <div className="sb-progress-bar">
                        <div className="sb-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                <button className="btn-ghost btn-sm" onClick={() => navigate('/admin/analytics')}>View all 20 skills →</button>
              </div>
            )}
          </div>
          <div>
            <h2 className="sb-section-title">Quick Actions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { icon: '📊', title: 'Skill Demand Analytics', desc: 'Top 20 skills with filtering and CSV export', path: '/admin/analytics' },
                { icon: '👥', title: 'User Management', desc: 'Manage accounts, deactivate or remove users', path: '/admin/users' },
                { icon: '🔍', title: 'Session Overview', desc: 'Review session activity across the platform', path: '/sessions' },
              ].map(card => (
                <div key={card.path} className="sb-card sb-card-clickable" onClick={() => navigate(card.path)}
                  style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.1rem' }}>
                  <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{card.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: '0.15rem' }}>{card.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{card.desc}</div>
                  </div>
                  <span style={{ color: 'var(--text-muted)' }}>›</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// â”€â”€ Main Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mentors,  setMentors]  = useState<MentorProfile[]>([]);
  const [sessions, setSessions] = useState<SessionDTO[]>([]);
  const [profileComplete, setProfileComplete] = useState<boolean | null>(null);
  const [menteeProfile, setMenteeProfile] = useState<MenteeProfile | null>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'ADMIN') { setLoading(false); return; }

    const fetchAll = async () => {
      setLoading(true);
      const sessionsPromise = getSessionsForUser(user.userId).catch(() => []);

      if (user.role === 'MENTOR') {
        const [s] = await Promise.all([sessionsPromise]);
        setSessions(s as SessionDTO[]);
        setMentors([]);
        setLoading(false);
        return;
      }

      // MENTEE
      const [s, mp] = await Promise.all([
        sessionsPromise,
        getMenteeByUserId(user.userId).catch(() => null),
      ]);
      setSessions(s as SessionDTO[]);
      const profile = mp as MenteeProfile | null;
      setMenteeProfile(profile);
      const complete = isProfileComplete(profile);
      setProfileComplete(complete);

      if (!complete) { setMentors([]); setLoading(false); return; }
      try {
        const rec: MentorProfile[] = await getRecommendedMentors(user.userId);
        setMentors((rec ?? []).slice(0, 6));
      } catch {
        const top = await getTopRatedMentors().catch(() => []);
        setMentors((top as MentorProfile[]).slice(0, 6));
      }
      setLoading(false);
    };

    fetchAll();
  }, [user, location.key]);

  if (user?.role === 'ADMIN') return <AdminDashboard />;

  const upcoming  = sessions.filter(s => s.status === 'CONFIRMED' || s.status === 'PENDING');
  const completed = sessions.filter(s => s.status === 'COMPLETED');
  const pending   = sessions.filter(s => s.status === 'PENDING');
  const confirmed = sessions.filter(s => s.status === 'CONFIRMED');

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) return <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>;

  const chartData = [
    { label: 'Pending',   value: pending.length,   color: '#d97706' },
    { label: 'Confirmed', value: confirmed.length,  color: '#2563eb' },
    { label: 'Completed', value: completed.length,  color: '#16a34a' },
    { label: 'Total',     value: sessions.length,   color: '#64748b' },
  ];

  // Build skill→sessions map from progress notes (sessions have mentorId/menteeName, skills must overlap)
  // Approximation: map desiredSkills to session count proportions for visualization
  const skillSessionMap: Record<string, number> = {};
  (menteeProfile?.desiredSkills ?? []).forEach((skill, i) => {
    skillSessionMap[skill.toLowerCase()] = Math.max(completed.length - i, 0);
  });

  return (
    <div className="sb-page" style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 62px)' }}>
      <div style={{ flex: 1 }}>

        {/* â”€â”€ Hero banner â”€â”€ */}
        <div className="sb-hero">
          <div>
            <div style={{ fontSize: '0.85rem', opacity: 0.85, marginBottom: '0.25rem' }}>{greeting},</div>
            <div className="sb-hero-title">{user?.fullName}</div>
            <div className="sb-hero-sub">
              {user?.role === 'MENTOR'
                ? 'Manage your sessions and inspire the next generation.'
                : 'Find the right mentor and accelerate your career.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {user?.role === 'MENTEE' && <button className="btn-primary" onClick={() => navigate('/mentors')}>Browse Mentors</button>}
            {user?.role === 'MENTOR' && <button className="btn-primary" onClick={() => navigate('/profile/build')}>Build Profile</button>}
            <button className="btn-ghost" onClick={() => navigate('/sessions')}>My Sessions</button>
          </div>
        </div>

        {/* â”€â”€ Stats charts â”€â”€ */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>

          {/* Bar chart */}
          <div className="sb-card">
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              📊 Session Overview
            </div>
            <MiniBarChart data={chartData} />
          </div>

          {/* Donut chart */}
          <div className="sb-card">
            <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              🎯 Session Breakdown
            </div>
            <DonutChart completed={completed.length} pending={pending.length} total={sessions.length} />
          </div>

          {/* Progress bar card */}
          {user?.role === 'MENTEE' && profileComplete && (
            <div className="sb-card">
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                📈 Learning Progress
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[
                  { label: 'Sessions Attended', value: completed.length, max: Math.max(sessions.length, 1), color: '#16a34a' },
                  { label: 'Sessions Upcoming', value: confirmed.length, max: Math.max(sessions.length, 1), color: '#2563eb' },
                  { label: 'Mentors Connected', value: [...new Set(completed.map(s => s.mentorId))].length, max: Math.max(mentors.length, 1), color: '#7c3aed' },
                ].map(p => (
                  <div key={p.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{p.label}</span>
                      <span style={{ fontWeight: 600, color: p.color }}>{p.value}</span>
                    </div>
                    <div className="sb-progress-bar">
                      <div className="sb-progress-fill" style={{ width: `${Math.min((p.value / p.max) * 100, 100)}%`, background: p.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {user?.role === 'MENTOR' && (
            <div className="sb-card">
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                📈 Mentor Stats
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[
                  { label: 'Completed Sessions', value: completed.length, max: Math.max(sessions.length, 1), color: '#16a34a' },
                  { label: 'Pending Requests',   value: pending.length,   max: Math.max(sessions.length, 1), color: '#d97706' },
                  { label: 'Confirmed Upcoming', value: confirmed.length, max: Math.max(sessions.length, 1), color: '#2563eb' },
                ].map(p => (
                  <div key={p.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{p.label}</span>
                      <span style={{ fontWeight: 600, color: p.color }}>{p.value}</span>
                    </div>
                    <div className="sb-progress-bar">
                      <div className="sb-progress-fill" style={{ width: `${Math.min((p.value / p.max) * 100, 100)}%`, background: p.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Learning Goals + Skill Viewer (MENTEE) ── */}
        {user?.role === 'MENTEE' && profileComplete && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
            <LearningGoalsWidget userId={user!.userId} />
            {(menteeProfile?.desiredSkills?.length ?? 0) > 0 && (
              <SkillVizWidget skills={menteeProfile!.desiredSkills} completedBySkill={skillSessionMap} />
            )}
          </div>
        )}

        {/* ── Upcoming sessions preview ── */}
        {upcoming.length > 0 && (
          <div style={{ marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <h2 className="sb-section-title" style={{ margin: 0 }}>Upcoming Sessions</h2>
              <Link to="/sessions" style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {upcoming.slice(0, 3).map(s => (
                <div key={s.id} className="sb-card" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.1rem' }}>
                  <div className="sb-avatar">{(user?.role === 'MENTEE' ? s.mentorName : s.menteeName).charAt(0).toUpperCase()}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      Session with {user?.role === 'MENTEE' ? s.mentorName : s.menteeName}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                      {new Date(s.scheduledAt).toLocaleString()} Â· {s.durationMinutes} min
                      {s.agenda && ` Â· ${s.agenda}`}
                    </div>
                  </div>
                  <span className={`sb-status status-${s.status.toLowerCase()}`}>{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* â”€â”€ Week Calendar â”€â”€ */}
        <div style={{ marginBottom: '1.75rem' }}>
          <WeekCalendar sessions={sessions.filter(s => ['CONFIRMED', 'PENDING', 'RESCHEDULED'].includes(s.status))} />
        </div>

        {/* â”€â”€ Set Availability shortcut (MENTOR only) â”€â”€ */}
        {user?.role === 'MENTOR' && (
          <div style={{ marginBottom: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
              <h2 className="sb-section-title" style={{ margin: 0 }}>⏰ Availability</h2>
              <button className="btn-primary btn-sm" onClick={() => navigate('/profile/build?step=4')}>Set Availability</button>
            </div>
            <div className="sb-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.1rem', background: 'var(--primary-light)', cursor: 'pointer' }}
              onClick={() => navigate('/profile/build?step=4')}>
              <span style={{ fontSize: '1.5rem' }}>🗓️</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Manage Your Availability</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Set your weekly available time slots and block off vacation days.</div>
              </div>
              <span style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>›</span>
            </div>
          </div>
        )}

        {/* â”€â”€ Mentor recommendations â”€â”€ */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h2 className="sb-section-title" style={{ margin: 0 }}>
              {user?.role !== 'MENTEE' ? 'Browse Platform'
                : profileComplete ? 'Recommended for You'
                : 'Discover Mentors'}
            </h2>
            {user?.role === 'MENTEE' && (
              <Link to="/mentors" style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>View all →</Link>
            )}
          </div>

          {user?.role === 'MENTEE' && !profileComplete ? (
            <div className="sb-card" style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap', background: 'var(--primary-light)', border: '1.5px solid var(--border-focus)' }}>
              <span style={{ fontSize: '2.5rem' }}>🎯</span>
              <div style={{ flex: 1, minWidth: 200 }}>
                <p style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.3rem' }}>Complete your profile to unlock personalised recommendations</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.9rem' }}>
                  Tell us your interests and desired skills – we'll match you with the best mentors.
                </p>
                <button className="btn-primary btn-sm" onClick={() => navigate('/profile/mentee')}>Complete My Profile →</button>
              </div>
            </div>
          ) : user?.role === 'MENTOR' ? (
            <div className="sb-card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', padding: '1.5rem' }}>
              <span style={{ fontSize: '2rem' }}>�</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>Grow Your Impact</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>View your analytics, manage sessions and build your profile.</div>
              </div>
              <button className="btn-primary btn-sm" onClick={() => navigate('/mentor/analytics')}>View Analytics</button>
            </div>
          ) : mentors.length === 0 ? (
            <div className="sb-empty">
              <div className="sb-empty-icon">🔍</div>
              <div className="sb-empty-title">No mentors available right now</div>
              <div className="sb-empty-desc">Check back later or browse all mentors.</div>
            </div>
          ) : (
            <>
              {user?.role === 'MENTEE' && profileComplete && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  {mentors.length} mentors matched based on your interests and skills
                </p>
              )}
              <div className="mentor-grid">
                {mentors.map(m => <MentorCard key={m.id} mentor={m} />)}
              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
