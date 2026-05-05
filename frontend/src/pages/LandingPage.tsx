// pages/LandingPage.tsx
// Public landing page for non-authenticated users
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTopRatedMentors } from '../services/api';
import { MentorProfile } from '../types';

const STATS = [
  { value: '500+', label: 'Active Mentors' },
  { value: '10K+', label: 'Sessions Booked' },
  { value: '4.8★', label: 'Average Rating' },
  { value: '50+', label: 'Industries Covered' },
];

const BENEFITS = [
  { icon: '🎯', title: 'Expert Matching', desc: 'Get matched with mentors who align with your career goals, industry, and skill interests.' },
  { icon: '📅', title: 'Flexible Scheduling', desc: 'Book 1-on-1 sessions at your convenience. Mentors set their own availability.' },
  { icon: '📈', title: 'Track Your Growth', desc: 'Log session notes, tag skills learned, and watch your progress timeline unfold.' },
  { icon: '💬', title: 'Honest Feedback', desc: 'Transparent reviews help you choose the right mentor. Mentors respond within 48 hours.' },
  { icon: '🔔', title: 'Stay Updated', desc: 'Real-time notifications for session confirmations, rescheduling, and new messages.' },
  { icon: '🏆', title: 'Build Your Brand', desc: 'Mentors build a verified profile with skills, experience, and ratings visible to all.' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Create Your Profile', desc: 'Sign up as a mentee or mentor. Tell us your goals, skills, and interests.', icon: '👤' },
  { step: '02', title: 'Find Your Mentor', desc: 'Browse mentors by industry and skill. Filter, sort and find the perfect match.', icon: '🔍' },
  { step: '03', title: 'Book a Session', desc: 'Choose a time slot that works for both of you. Add agenda and goals.', icon: '📅' },
  { step: '04', title: 'Grow Together', desc: 'Attend the session, take notes, track skills, and leave a review.', icon: '🚀' },
];

function MentorCard({ mentor }: { mentor: MentorProfile }) {
  const navigate = useNavigate();
  const initials = mentor.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  return (
    <div style={{
      background: '#fff', borderRadius: 16, padding: '1.5rem',
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0',
      display: 'flex', flexDirection: 'column', gap: '0.75rem',
      transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer',
    }}
      onClick={() => navigate('/login')}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 30px rgba(0,0,0,0.14)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {mentor.profileImageUrl ? (
          <img src={mentor.profileImageUrl} alt={mentor.fullName}
            style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #dbeafe' }} />
        ) : (
          <div style={{
            width: 52, height: 52, borderRadius: '50%', background: '#2563eb',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '1.1rem', flexShrink: 0,
          }}>{initials}</div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>{mentor.fullName}</div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {mentor.headline || (mentor.designation && mentor.company ? `${mentor.designation} at ${mentor.company}` : '')}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.2rem' }}>
            {[1,2,3,4,5].map(i => (
              <span key={i} style={{ color: i <= Math.round(mentor.averageRating) ? '#f59e0b' : '#d1d5db', fontSize: '0.8rem' }}>★</span>
            ))}
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{mentor.averageRating.toFixed(1)} ({mentor.totalReviews})</span>
          </div>
        </div>
      </div>
      {(mentor.skills ?? []).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
          {(mentor.skills ?? []).slice(0, 4).map(s => (
            <span key={s.skillName} style={{
              background: '#dbeafe', color: '#1d4ed8', fontSize: '0.72rem',
              padding: '2px 8px', borderRadius: 20, fontWeight: 500,
            }}>{s.skillName}</span>
          ))}
          {(mentor.skills ?? []).length > 4 && (
            <span style={{ background: '#f1f5f9', color: '#64748b', fontSize: '0.72rem', padding: '2px 8px', borderRadius: 20 }}>
              +{mentor.skills.length - 4}
            </span>
          )}
        </div>
      )}
      <div style={{ display: 'flex', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.9rem' }}>{mentor.totalSessions}</div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Sessions</div>
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.9rem' }}>{mentor.yearsOfExperience ?? '—'}</div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Yrs Exp</div>
        </div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontWeight: 700, color: '#2563eb', fontSize: '0.9rem' }}>{mentor.totalReviews}</div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Reviews</div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const [topMentors, setTopMentors] = useState<MentorProfile[]>([]);

  useEffect(() => {
    getTopRatedMentors().then((data: any) => setTopMentors((data as MentorProfile[]).slice(0, 6))).catch(() => {});
  }, []);

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", color: '#0f172a', overflowX: 'hidden' }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(15,23,42,0.97)', backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        padding: '0 2rem', height: 62,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.2rem', fontWeight: 700, color: '#fff' }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(96,165,250,0.18)', border: '1px solid rgba(96,165,250,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          Skill<span style={{ color: '#60a5fa' }}>Builder</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate('/login')} style={{
            background: 'transparent', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(255,255,255,0.2)',
            padding: '0.45rem 1.2rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.875rem', fontFamily: 'Inter,sans-serif',
          }}>Sign In</button>
          <button onClick={() => navigate('/register')} style={{
            background: '#2563eb', color: '#fff', border: 'none',
            padding: '0.45rem 1.2rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.875rem', fontFamily: 'Inter,sans-serif', fontWeight: 600,
          }}>Get Started Free</button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{
        background: 'linear-gradient(160deg, #0f172a 0%, #1e3a5f 45%, #1e40af 100%)',
        color: '#fff', padding: '5rem 2rem 6rem',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <div style={{
            display: 'inline-block', background: 'rgba(96,165,250,0.15)', border: '1px solid rgba(96,165,250,0.3)',
            padding: '0.3rem 1rem', borderRadius: 20, fontSize: '0.8rem', color: '#93c5fd',
            fontWeight: 500, marginBottom: '1.5rem',
          }}>
            🚀 India's Premier Mentoring Platform
          </div>
          <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: '1.25rem', letterSpacing: '-0.5px' }}>
            Accelerate Your Career with<br />
            <span style={{ background: 'linear-gradient(90deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Expert Mentorship
            </span>
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.8, lineHeight: 1.7, marginBottom: '2.5rem', maxWidth: 540, margin: '0 auto 2.5rem' }}>
            Connect with industry experts, book personalised 1-on-1 sessions, and unlock your professional potential — all in one platform.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/register')} style={{
              background: '#2563eb', color: '#fff', border: 'none', padding: '0.85rem 2.5rem',
              borderRadius: 10, cursor: 'pointer', fontSize: '1rem', fontWeight: 700, fontFamily: 'Inter,sans-serif',
              boxShadow: '0 4px 20px rgba(37,99,235,0.4)', transition: 'all 0.2s',
            }}
              onMouseEnter={e => { (e.currentTarget).style.background = '#1d4ed8'; (e.currentTarget).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget).style.background = '#2563eb'; (e.currentTarget).style.transform = 'translateY(0)'; }}
            >
              Start For Free →
            </button>
            <button onClick={() => navigate('/login')} style={{
              background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1.5px solid rgba(255,255,255,0.25)',
              padding: '0.85rem 2rem', borderRadius: 10, cursor: 'pointer', fontSize: '1rem', fontFamily: 'Inter,sans-serif',
              transition: 'all 0.2s',
            }}
              onMouseEnter={e => { (e.currentTarget).style.background = 'rgba(255,255,255,0.2)'; }}
              onMouseLeave={e => { (e.currentTarget).style.background = 'rgba(255,255,255,0.1)'; }}
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div style={{
          maxWidth: 700, margin: '4rem auto 0',
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem',
        }}>
          {STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#60a5fa' }}>{s.value}</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.65, marginTop: '0.2rem' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Benefits ── */}
      <section style={{ padding: '5rem 2rem', background: '#f8fafc' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>Why Choose SkillBuilder?</h2>
            <p style={{ color: '#64748b', maxWidth: 480, margin: '0 auto', lineHeight: 1.7 }}>
              Everything you need to learn smarter and grow faster — in one platform.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {BENEFITS.map(b => (
              <div key={b.title} style={{
                background: '#fff', borderRadius: 14, padding: '1.75rem',
                border: '1px solid #e2e8f0', transition: 'box-shadow 0.2s',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 30px rgba(0,0,0,0.10)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>{b.icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>{b.title}</h3>
                <p style={{ color: '#64748b', fontSize: '0.875rem', lineHeight: 1.65 }}>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section style={{ padding: '5rem 2rem', background: '#fff' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>How It Works</h2>
            <p style={{ color: '#64748b', maxWidth: 420, margin: '0 auto' }}>Get started in minutes. No complicated setup required.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.step} style={{ textAlign: 'center', position: 'relative' }}>
                {i < HOW_IT_WORKS.length - 1 && (
                  <div style={{
                    position: 'absolute', top: 30, left: '60%', width: '80%', height: 2,
                    background: 'linear-gradient(90deg, #dbeafe, #93c5fd)',
                    display: 'block', zIndex: 0,
                  }} />
                )}
                <div style={{
                  width: 60, height: 60, borderRadius: '50%', margin: '0 auto 1rem',
                  background: 'linear-gradient(135deg, #dbeafe, #ede9fe)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem', position: 'relative', zIndex: 1,
                  border: '2px solid #bfdbfe',
                }}>
                  {step.icon}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#2563eb', marginBottom: '0.4rem', letterSpacing: '1px' }}>
                  STEP {step.step}
                </div>
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.4rem' }}>{step.title}</h3>
                <p style={{ color: '#64748b', fontSize: '0.83rem', lineHeight: 1.6 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Top Mentors ── */}
      {topMentors.length > 0 && (
        <section style={{ padding: '5rem 2rem', background: '#f8fafc' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>Meet Our Top Mentors</h2>
              <p style={{ color: '#64748b', maxWidth: 420, margin: '0 auto' }}>
                Industry experts ready to guide your career journey.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
              {topMentors.map(m => <MentorCard key={m.id} mentor={m} />)}
            </div>
            <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
              <button onClick={() => navigate('/register')} style={{
                background: '#2563eb', color: '#fff', border: 'none',
                padding: '0.75rem 2.5rem', borderRadius: 10, cursor: 'pointer',
                fontSize: '0.95rem', fontWeight: 600, fontFamily: 'Inter,sans-serif',
              }}>
                See All Mentors →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ── */}
      <section style={{
        background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 50%, #7c3aed 100%)',
        color: '#fff', padding: '5rem 2rem', textAlign: 'center',
      }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '1rem' }}>
            Ready to Level Up Your Career?
          </h2>
          <p style={{ opacity: 0.85, fontSize: '1rem', lineHeight: 1.7, marginBottom: '2rem' }}>
            Join thousands of professionals who've accelerated their growth with SkillBuilder. It's completely free to get started.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/register')} style={{
              background: '#fff', color: '#2563eb', border: 'none',
              padding: '0.85rem 2.5rem', borderRadius: 10, cursor: 'pointer',
              fontSize: '1rem', fontWeight: 700, fontFamily: 'Inter,sans-serif',
            }}>
              Join as Mentee
            </button>
            <button onClick={() => navigate('/register')} style={{
              background: 'rgba(255,255,255,0.15)', color: '#fff',
              border: '2px solid rgba(255,255,255,0.4)',
              padding: '0.85rem 2.5rem', borderRadius: 10, cursor: 'pointer',
              fontSize: '1rem', fontFamily: 'Inter,sans-serif',
            }}>
              Become a Mentor
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ background: '#0f172a', color: 'rgba(255,255,255,0.6)', padding: '3rem 2rem 2rem' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff' }}>SkillBuilder</span>
              </div>
              <p style={{ fontSize: '0.83rem', lineHeight: 1.7 }}>
                India's premier mentoring platform connecting talent with industry experts.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 600, color: '#fff', marginBottom: '0.75rem', fontSize: '0.875rem' }}>Platform</div>
              {['Browse Mentors', 'How It Works', 'For Companies', 'Become a Mentor'].map(l => (
                <div key={l} style={{ fontSize: '0.83rem', marginBottom: '0.4rem', cursor: 'pointer' }}
                  onClick={() => navigate('/register')}>{l}</div>
              ))}
            </div>
            <div>
              <div style={{ fontWeight: 600, color: '#fff', marginBottom: '0.75rem', fontSize: '0.875rem' }}>Account</div>
              {['Sign In', 'Create Account', 'Forgot Password'].map(l => (
                <div key={l} style={{ fontSize: '0.83rem', marginBottom: '0.4rem', cursor: 'pointer' }}
                  onClick={() => navigate(l === 'Sign In' ? '/login' : l === 'Create Account' ? '/register' : '/forgot-password')}>{l}</div>
              ))}
            </div>
            <div>
              <div style={{ fontWeight: 600, color: '#fff', marginBottom: '0.75rem', fontSize: '0.875rem' }}>Contact</div>
              <div style={{ fontSize: '0.83rem', marginBottom: '0.4rem' }}>support@skillbuilder.com</div>
              <div style={{ fontSize: '0.83rem', marginBottom: '0.4rem' }}>+91 98765 43210</div>
              <div style={{ fontSize: '0.83rem' }}>Bengaluru, India</div>
            </div>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem' }}>© 2025 SkillBuilder — LTIMindtree Mentoring Platform</span>
            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.8rem' }}>
              <span style={{ cursor: 'pointer' }}>Privacy Policy</span>
              <span style={{ cursor: 'pointer' }}>Terms of Service</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
