// pages/FeedbackPage.tsx — US24 Feature suggestion / feedback form (MENTOR & MENTEE only)
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  submitFeedback, getMyFeedback,
} from '../services/api';
import Footer from '../components/Footer';

interface FeedbackDTO {
  id: number;
  userId: number;
  userFullName: string;
  userRole?: string;
  category: string;
  title: string;
  description?: string;
  status: string;
  upvoteCount: number;
  adminNote?: string;
  createdAt: string;
}

const CATEGORIES = ['FEATURE', 'BUG', 'IMPROVEMENT', 'OTHER'] as const;
const CATEGORY_LABELS: Record<string, string> = {
  FEATURE: '✨ Feature', BUG: '🐛 Bug', IMPROVEMENT: '⚙️ Improvement', OTHER: '💬 Other',
};
const STATUS_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  PENDING:      { label: 'Pending',      bg: '#fef9c3', color: '#854d0e' },
  UNDER_REVIEW: { label: 'Under Review', bg: '#dbeafe', color: '#1e40af' },
  IMPLEMENTED:  { label: 'Implemented',  bg: '#dcfce7', color: '#166534' },
  DISMISSED:    { label: 'Dismissed',    bg: '#f1f5f9', color: '#64748b' },
};

type ActiveView = 'submit' | 'mine' | 'implemented';

export default function FeedbackPage() {
  const { user } = useAuth();
  const [view,        setView]        = useState<ActiveView>('submit');
  const [myFeedback,  setMyFeedback]  = useState<FeedbackDTO[]>([]);
  const [loading,     setLoading]     = useState(false);

  // Submit form state
  const [category,    setCategory]    = useState<string>('FEATURE');
  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [formError,   setFormError]   = useState('');
  const [submitted,   setSubmitted]   = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const mine: FeedbackDTO[] = await getMyFeedback(user!.userId);
      mine.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setMyFeedback(mine);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setFormError('Title is required.'); return; }
    setSubmitting(true); setFormError('');
    try {
      await submitFeedback(user!.userId, { category, title: title.trim(), description: description.trim() || undefined });
      setSubmitted(true);
      setTitle(''); setDescription(''); setCategory('FEATURE');
      await loadData();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Submission failed.');
    } finally { setSubmitting(false); }
  };

  const FeedbackCard = ({ fb }: { fb: FeedbackDTO }) => {
    const st = STATUS_LABELS[fb.status] ?? STATUS_LABELS['PENDING'];
    const submittedDate = new Date(fb.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'numeric', year: 'numeric' });
    return (
      <div className="sb-card" style={{ padding: '1rem 1.25rem', marginBottom: '0.75rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, background: 'var(--primary-light)',
              color: 'var(--primary)', borderRadius: 999, padding: '2px 8px' }}>
              {CATEGORY_LABELS[fb.category] ?? fb.category}
            </span>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, borderRadius: 999,
              padding: '2px 8px', background: st.bg, color: st.color }}>
              {st.label}
            </span>
          </div>
          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
            {fb.title}
          </div>
          {fb.description && (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {fb.description}
            </div>
          )}
          {fb.adminNote && (
            <div style={{ marginTop: '0.4rem', fontSize: '0.78rem', color: 'var(--primary)',
              background: 'var(--primary-light)', borderRadius: 'var(--radius-sm)', padding: '0.3rem 0.6rem' }}>
              Admin note: {fb.adminNote}
            </div>
          )}
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
            {submittedDate}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="sb-page" style={{ maxWidth: 780 }}>
      <h1 className="sb-page-title">Feedback & Suggestions</h1>
      <p className="sb-page-subtitle">Help shape SkillBuilder — your ideas drive our roadmap</p>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {([
          ['submit',      '✏️ Submit Idea'],
          ['mine',        '🙋 My Submissions'],
          ['implemented', '🚀 Implemented'],
        ] as [ActiveView, string][]).map(([v, label]) => (
          <button key={v} onClick={() => { setView(v); setSubmitted(false); }}
            className={`filter-pill${view === v ? ' active' : ''}`}>
            {label}
          </button>
        ))}
      </div>

      {loading && view !== 'submit' && <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>}

      {/* Submit form */}
      {view === 'submit' && (
        submitted ? (
          <div className="sb-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🎉</div>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Thank you for your feedback!</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Your suggestion has been submitted and will be reviewed by our team.
            </p>
            <button className="btn-primary" onClick={() => { setSubmitted(false); setView('mine'); }}>
              View My Submissions
            </button>
          </div>
        ) : (
          <div className="sb-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.25rem', color: 'var(--text-primary)' }}>Submit a New Idea</h3>

            {formError && <div className="sb-alert sb-alert-error" style={{ marginBottom: '0.75rem' }}>{formError}</div>}

            <div className="sb-form-group">
              <label className="sb-label">Category</label>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {CATEGORIES.map(c => (
                  <button key={c} type="button" onClick={() => setCategory(c)} style={{
                    padding: '0.4rem 0.85rem', borderRadius: 999, cursor: 'pointer',
                    border: category === c ? '1.5px solid var(--primary)' : '1.5px solid var(--border)',
                    background: category === c ? 'var(--primary-light)' : 'var(--bg-subtle)',
                    color: category === c ? 'var(--primary)' : 'var(--text-secondary)',
                    fontWeight: category === c ? 700 : 400, fontSize: '0.82rem',
                    fontFamily: 'Inter,sans-serif',
                  }}>{CATEGORY_LABELS[c]}</button>
                ))}
              </div>
            </div>

            <div className="sb-form-group">
              <label className="sb-label">Title *</label>
              <input className="sb-input" maxLength={200} placeholder="Summarize your idea in one line"
                value={title} onChange={e => setTitle(e.target.value)} />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{title.length}/200</span>
            </div>

            <div className="sb-form-group">
              <label className="sb-label">Description (optional)</label>
              <textarea className="sb-input" rows={4} maxLength={2000}
                placeholder="Describe your idea in detail — what problem does it solve?"
                value={description} onChange={e => setDescription(e.target.value)}
                style={{ resize: 'vertical' }} />
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{description.length}/2000</span>
            </div>

            <button className="btn-primary" onClick={handleSubmit} disabled={submitting || !title.trim()}
              style={{ opacity: submitting || !title.trim() ? 0.6 : 1 }}>
              {submitting ? 'Submitting…' : 'Submit Feedback'}
            </button>
          </div>
        )
      )}

      {/* My submissions */}
      {view === 'mine' && !loading && (
        myFeedback.length === 0
          ? <div className="sb-empty-state"><p>You haven't submitted any feedback yet.</p></div>
          : myFeedback.map(f => <FeedbackCard key={f.id} fb={f} />)
      )}

      {/* Implemented */}
      {view === 'implemented' && !loading && (
        myFeedback.filter(f => f.status === 'IMPLEMENTED').length === 0 ? (
          <div className="sb-empty-state"><p>No implemented ideas yet.</p></div>
        ) : (
          <>
            <div className="sb-alert" style={{ marginBottom: '1rem', background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}>
              🎉 These suggestions have been implemented — thanks to your feedback!
            </div>
            {myFeedback.filter(f => f.status === 'IMPLEMENTED').map(f => <FeedbackCard key={f.id} fb={f} />)}
          </>
        )
      )}

      <Footer />
    </div>
  );
}
