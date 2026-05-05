// pages/AdminFeedbackPage.tsx — Admin view for all feedback submissions
import React, { useEffect, useState } from 'react';
import { getAllFeedback, updateFeedbackStatus } from '../services/api';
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

const CATEGORY_LABELS: Record<string, string> = {
  FEATURE: '✨ Feature', BUG: '🐛 Bug', IMPROVEMENT: '⚙️ Improvement', OTHER: '💬 Other',
};

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

export default function AdminFeedbackPage() {
  const [feedbacks,  setFeedbacks]  = useState<FeedbackDTO[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [toast,      setToast]      = useState('');
  const [markingId,  setMarkingId]  = useState<number | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const data: FeedbackDTO[] = await getAllFeedback();
      // Sort newest first
      data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setFeedbacks(data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleMarkImplemented = async (id: number) => {
    setMarkingId(id);
    try {
      await updateFeedbackStatus(id, 'IMPLEMENTED');
      setFeedbacks(prev => prev.map(f => f.id === id ? { ...f, status: 'IMPLEMENTED' } : f));
      showToast('Marked as Implemented!');
    } catch {
      showToast('Failed to update status.');
    } finally {
      setMarkingId(null);
    }
  };

  const FeedbackCard = ({ fb }: { fb: FeedbackDTO }) => {
    const isImplemented = fb.status === 'IMPLEMENTED';
    const roleLabel = fb.userRole
      ? fb.userRole.charAt(0) + fb.userRole.slice(1).toLowerCase()
      : '';
    const dateLabel = formatDate(fb.createdAt);

    return (
      <div className="sb-card" style={{ padding: '1rem 1.25rem', marginBottom: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, background: 'var(--primary-light)',
                color: 'var(--primary)', borderRadius: 999, padding: '2px 8px' }}>
                {CATEGORY_LABELS[fb.category] ?? fb.category}
              </span>
              {isImplemented && (
                <span style={{ fontSize: '0.72rem', fontWeight: 600, borderRadius: 999,
                  padding: '2px 8px', background: '#dcfce7', color: '#166534' }}>
                  ✅ Implemented
                </span>
              )}
              {!isImplemented && (
                <span style={{ fontSize: '0.72rem', fontWeight: 600, borderRadius: 999,
                  padding: '2px 8px', background: '#fef9c3', color: '#854d0e' }}>
                  Pending
                </span>
              )}
            </div>

            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
              {fb.title}
            </div>

            {fb.description && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '0.25rem' }}>
                {fb.description}
              </div>
            )}

            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              by {fb.userFullName}{roleLabel ? `(${roleLabel})` : ''} · {dateLabel}
            </div>
          </div>

          {/* Mark as Implemented button — only for pending */}
          {!isImplemented && (
            <div style={{ flexShrink: 0 }}>
              <button
                onClick={() => handleMarkImplemented(fb.id)}
                disabled={markingId === fb.id}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1.5px solid #16a34a',
                  background: markingId === fb.id ? '#dcfce7' : '#f0fdf4',
                  color: '#16a34a',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: markingId === fb.id ? 'not-allowed' : 'pointer',
                  fontFamily: 'Inter,sans-serif',
                  opacity: markingId === fb.id ? 0.7 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {markingId === fb.id ? 'Saving…' : '✓ Mark Implemented'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="sb-page" style={{ maxWidth: 860 }}>
      <h1 className="sb-page-title">Feedback & Suggestions</h1>
      <p className="sb-page-subtitle">All ideas submitted by mentors and mentees</p>

      {loading ? (
        <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
      ) : feedbacks.length === 0 ? (
        <div className="sb-empty-state"><p>No feedback submitted yet.</p></div>
      ) : (
        feedbacks.map(f => <FeedbackCard key={f.id} fb={f} />)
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
