// pages/SessionsPage.tsx
// Sessions management — light clean design with proper status UI
import React, { useEffect, useState } from 'react';
import { getSessionsForUser, cancelSession, respondToSession, rejectSession,
         submitReview, rescheduleSession, completeSession, getMentorByUserId } from '../services/api';
import { SessionDTO } from '../types';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

const STATUS_TABS = ['ALL', 'PENDING', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'REJECTED'];

const REJECTION_REASONS = [
  'Schedule conflict',
  'Outside my expertise area',
  'Insufficient session details provided',
  'Already at full capacity',
  'Other',
];

// ── Cancel Confirm Modal ──────────────────────────────────────────────────────
function CancelConfirmModal({ session, onClose, onConfirm }: {
  session: SessionDTO; onClose: () => void; onConfirm: () => void;
}) {
  const hoursUntil = (new Date(session.scheduledAt).getTime() - Date.now()) / 3_600_000;
  const isPending  = session.status === 'PENDING';
  const tooLate    = !isPending && hoursUntil < 24;

  return (
    <div className="sb-overlay" onClick={onClose}>
      <div className="sb-modal" onClick={e => e.stopPropagation()}>
        <h3 className="sb-modal-title">Cancel Session?</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Session with {session.mentorName || session.menteeName} on {new Date(session.scheduledAt).toLocaleString()}
        </p>
        {tooLate ? (
          <div className="sb-alert sb-alert-error" style={{ marginBottom: '1rem' }}>
            ⚠️ Sessions can only be cancelled at least 24 hours in advance. This session is too close to cancel.
          </div>
        ) : (
          <div className="sb-alert sb-alert-error" style={{ marginBottom: '1rem' }}>
            ⚠️ This action cannot be undone. Both you and the other party will be notified.
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-ghost" onClick={onClose} style={{ flex: 1 }}>Keep Session</button>
          {!tooLate && (
            <button className="btn-danger" onClick={onConfirm} style={{ flex: 2 }}>
              Confirm Cancellation
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Reject Modal ──────────────────────────────────────────────────────────────
function RejectModal({ session, onClose, onConfirm }: {
  session: SessionDTO; onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="sb-overlay" onClick={onClose}>

      <div className="sb-modal" onClick={e => e.stopPropagation()}>

        <h3 className="sb-modal-title">Reject Session Request</h3>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          with {session.menteeName} — {new Date(session.scheduledAt).toLocaleString()}
        </p>

        <label className="sb-label">Select a reason *</label>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1.5rem', marginTop: '0.5rem' }}>
          {REJECTION_REASONS.map(r => (
            <button key={r} type="button" onClick={() => setReason(r)} style={{
              padding: '0.55rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer',
              textAlign: 'left', fontSize: '0.875rem', fontFamily: "'Inter', sans-serif",
              background: reason === r ? 'var(--primary-light)' : 'var(--bg-subtle)',
              border: reason === r ? '1.5px solid var(--primary)' : '1.5px solid var(--border)',
              color: reason === r ? 'var(--primary)' : 'var(--text-secondary)',
              fontWeight: reason === r ? 600 : 400,
            }}>
              {r}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-ghost" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button className="btn-danger" disabled={!reason} onClick={() => reason && onConfirm(reason)}
            style={{ flex: 2, opacity: reason ? 1 : 0.5, cursor: reason ? 'pointer' : 'not-allowed' }}>
            Confirm Rejection
          </button>
        </div>

      </div>
    </div>
  );
}

// ── Review Modal ──────────────────────────────────────────────────────────────
function ReviewModal({ session, onClose, onSubmit }: {
  session: SessionDTO; onClose: () => void; onSubmit: () => void;
}) {
  const { user } = useAuth();
  const [knowledgeRating,      setKnowledgeRating]      = useState(0);
  const [communicationRating,  setCommunicationRating]  = useState(0);
  const [helpfulnessRating,    setHelpfulnessRating]    = useState(0);
  const [comment, setComment]   = useState('');
  const [anon, setAnon]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const StarRow = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <div className="sb-form-group">
      <label className="sb-label">{label} *</label>
      <div style={{ display: 'flex', gap: '0.4rem' }}>
        {[1,2,3,4,5].map(star => (
          <span key={star} onClick={() => onChange(star)}
            className={`rating-star${star <= value ? ' active' : ''}`}>★</span>
        ))}
      </div>
    </div>
  );

  const handleSubmit = async () => {
    if (knowledgeRating === 0 || communicationRating === 0 || helpfulnessRating === 0) {
      setError('Please rate all three categories'); return;
    }
    setLoading(true);
    try {
      await submitReview({
        menteeId: user!.userId, sessionId: session.id,
        knowledgeRating, communicationRating, helpfulnessRating,
        comment: comment.trim() || undefined, anonymous: anon
      });
      onSubmit();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally { setLoading(false); }
  };

  return (
    <div className="sb-overlay" onClick={onClose}>
      <div className="sb-modal" onClick={e => e.stopPropagation()}>
        <h3 className="sb-modal-title">Rate your session</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          with {session.mentorName}
        </p>

        {error && <div className="sb-alert sb-alert-error">{error}</div>}

        <StarRow label="Knowledge" value={knowledgeRating} onChange={setKnowledgeRating} />
        <StarRow label="Communication" value={communicationRating} onChange={setCommunicationRating} />
        <StarRow label="Helpfulness" value={helpfulnessRating} onChange={setHelpfulnessRating} />

        <div className="sb-form-group">
          <label className="sb-label">Comments (optional)</label>
          <textarea className="sb-input" rows={3} placeholder="Share your experience…"
            value={comment} onChange={e => setComment(e.target.value)}
            style={{ resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <input type="checkbox" id="anon" checked={anon} onChange={e => setAnon(e.target.checked)}
            style={{ width: 16, height: 16, cursor: 'pointer' }} />
          <label htmlFor="anon" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            Submit anonymously
          </label>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-ghost" onClick={onClose} style={{ flex: 1 }}>Skip for now</button>
          <button className="btn-primary" onClick={handleSubmit}
            disabled={loading || knowledgeRating === 0 || communicationRating === 0 || helpfulnessRating === 0}
            style={{ flex: 2, opacity: loading || knowledgeRating === 0 || communicationRating === 0 || helpfulnessRating === 0 ? 0.6 : 1 }}>
            {loading ? 'Submitting…' : 'Submit Review'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Reschedule Modal ──────────────────────────────────────────────────────────
function RescheduleModal({ session, onClose, onSuccess }: {
  session: SessionDTO; onClose: () => void; onSuccess: () => void;
}) {
  const [mentor,       setMentor]       = useState<any>(null);
  const [loadingMentor,setLoadingMentor]= useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [durationMinutes, setDuration]  = useState(session.durationMinutes);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');

  useEffect(() => {
    getMentorByUserId(session.mentorId)
      .then((m: any) => setMentor(m))
      .catch(() => setError('Could not load mentor availability.'))
      .finally(() => setLoadingMentor(false));
  }, [session.mentorId]);

  const DAY_NAMES = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];

  const availMap: Record<string, { startTime: string; endTime: string; timezone: string }[]> = {};
  ((mentor?.availabilities) ?? []).forEach((a: any) => {
    if (!availMap[a.dayOfWeek]) availMap[a.dayOfWeek] = [];
    availMap[a.dayOfWeek].push({ startTime: a.startTime, endTime: a.endTime, timezone: a.timezone });
  });
  const blockedSet = new Set<string>(
    ((mentor?.availabilities) ?? []).flatMap((a: any) => (a.blockedDates ?? []))
  );

  const today = new Date(); today.setHours(0,0,0,0);
  const calStart = new Date(today);
  calStart.setDate(today.getDate() + 1);
  const dowOffset = (calStart.getDay() + 6) % 7;
  calStart.setDate(calStart.getDate() - dowOffset);
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(calStart);
      day.setDate(calStart.getDate() + w * 7 + d);
      week.push(day);
    }
    weeks.push(week);
  }
  const toYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,'0');
    const dd = String(d.getDate()).padStart(2,'0');
    return `${y}-${m}-${dd}`;
  };
  const isAvailableDay = (d: Date) => DAY_NAMES[d.getDay()] in availMap;
  const isBlocked      = (d: Date) => blockedSet.has(toYMD(d));
  const isPast         = (d: Date) => d <= today;
  const isSelectable   = (d: Date) => !isPast(d) && isAvailableDay(d) && !isBlocked(d);

  const handleDateClick = (d: Date) => {
    if (!isSelectable(d)) return;
    setSelectedDate(toYMD(d));
    setSelectedTime('');
    setError('');
  };

  const timeOptions: string[] = [];
  if (selectedDate) {
    const dayName = DAY_NAMES[new Date(selectedDate + 'T00:00:00').getDay()];
    const slots = availMap[dayName] ?? [];
    const seen = new Set<string>();
    for (const slot of slots) {
      const [sh, sm] = slot.startTime.split(':').map(Number);
      const [eh, em] = slot.endTime.split(':').map(Number);
      let cur = sh * 60 + sm;
      const end = eh * 60 + em;
      while (cur < end) {
        const hh = String(Math.floor(cur/60)).padStart(2,'0');
        const mm = String(cur%60).padStart(2,'0');
        const t = `${hh}:${mm}`;
        if (!seen.has(t)) { seen.add(t); timeOptions.push(t); }
        cur += 30;
      }
    }
    timeOptions.sort();
  }

  const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const headerMonth = weeks[2][0];

  const handleConfirm = async () => {
    if (!selectedDate || !selectedTime) { setError('Please select a date and time'); return; }
    const scheduledAt = `${selectedDate}T${selectedTime}:00`;
    const hrs = (new Date(scheduledAt).getTime() - Date.now()) / 3_600_000;
    if (hrs < 24) { setError('New time must be at least 24 hours from now'); return; }
    setLoading(true); setError('');
    try {
      await rescheduleSession(session.id, { mentorId: session.mentorId, scheduledAt, durationMinutes });
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Reschedule failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="sb-overlay" onClick={onClose}>
      <div className="sb-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="sb-modal-title">Reschedule Session</h3>
          <button className="btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: '0.75rem' }}>
          Current: {new Date(session.scheduledAt).toLocaleString()} with {session.mentorName}
        </p>

        {error && <div className="sb-alert sb-alert-error" style={{ marginBottom: '0.75rem' }}>{error}</div>}

        {loadingMentor ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading availability…</div>
        ) : (
          <>
            {/* Legend */}
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.72rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--primary)', display: 'inline-block' }} /> Available
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#fca5a5', display: 'inline-block' }} /> Blocked
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--bg-subtle)', border: '1px solid var(--border)', display: 'inline-block' }} /> Unavailable
              </span>
            </div>

            {/* Month header */}
            <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
              {MONTH_NAMES[headerMonth.getMonth()]} {headerMonth.getFullYear()}
            </div>

            {/* Day-of-week header */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
              {DAY_LABELS.map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', padding: '2px 0' }}>{d}</div>
              ))}
            </div>

            {/* Calendar grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: '1rem' }}>
              {weeks.flat().map((day, idx) => {
                const ymd = toYMD(day);
                const selectable = isSelectable(day);
                const blocked    = isBlocked(day);
                const past       = isPast(day);
                const available  = isAvailableDay(day);
                const isSelected = ymd === selectedDate;
                const isCurrentMonth = day.getMonth() === headerMonth.getMonth();

                let bg = 'transparent';
                let border = '1px solid transparent';
                let color = 'var(--text-muted)';
                let cursor = 'default';

                if (isSelected) { bg = 'var(--primary)'; color = '#fff'; border = '1px solid var(--primary)'; }
                else if (blocked) { bg = '#fca5a5'; color = '#991b1b'; border = '1px solid #f87171'; }
                else if (selectable) { bg = 'var(--primary-light)'; color = 'var(--primary)'; border = '1px solid var(--border-focus)'; cursor = 'pointer'; }
                else if (!isCurrentMonth || past || !available) { bg = 'var(--bg-subtle)'; color = 'var(--text-muted)'; border = '1px solid var(--border)'; }

                return (
                  <div key={idx} onClick={() => selectable && handleDateClick(day)}
                    style={{ borderRadius: 'var(--radius-sm)', padding: '4px 2px', textAlign: 'center', fontSize: '0.75rem', fontWeight: isSelected ? 700 : 500, background: bg, border, color, cursor, transition: 'all 0.1s', userSelect: 'none' }}>
                    {day.getDate()}
                  </div>
                );
              })}
            </div>

            {/* Time slots */}
            {selectedDate && (
              <div className="sb-form-group" style={{ marginBottom: '0.75rem' }}>
                <label className="sb-label">Available time slots for {selectedDate}</label>
                {timeOptions.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--danger)' }}>No slots available for this day.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.35rem' }}>
                    {timeOptions.map(t => (
                      <button key={t} type="button" onClick={() => { setSelectedTime(t); setError(''); }}
                        style={{ padding: '0.3rem 0.75rem', borderRadius: 'var(--radius-sm)', border: selectedTime === t ? '1.5px solid var(--primary)' : '1.5px solid var(--border)', background: selectedTime === t ? 'var(--primary-light)' : 'var(--bg-subtle)', color: selectedTime === t ? 'var(--primary)' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: selectedTime === t ? 700 : 400, fontSize: '0.82rem', fontFamily: "'Inter',sans-serif" }}>
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Duration */}
            <div className="sb-form-group" style={{ marginBottom: '0.75rem' }}>
              <label className="sb-label">Duration (minutes)</label>
              <select className="sb-input" value={durationMinutes} onChange={e => setDuration(Number(e.target.value))}>
                {[30, 45, 60].map(d => <option key={d} value={d}>{d} min</option>)}
              </select>
            </div>

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Both parties will be notified of the new schedule.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button className="btn-ghost" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
              <button className="btn-primary" onClick={handleConfirm}
                disabled={loading || !selectedDate || !selectedTime}
                style={{ flex: 2, opacity: loading || !selectedDate || !selectedTime ? 0.6 : 1 }}>
                {loading ? 'Confirming…' : 'Confirm Reschedule'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Session Card ──────────────────────────────────────────────────────────────
function SessionCard({ session, userRole, onAction }: {
  session: SessionDTO;
  userRole: string;
  onAction: (type: string, session: SessionDTO) => void;
}) {
  const isPast     = new Date(session.scheduledAt) < new Date();
  const otherName  = userRole === 'MENTEE' ? session.mentorName : session.menteeName;
  const initial    = otherName.charAt(0).toUpperCase();

  return (
    <div className="sb-card" style={{ padding: '1.1rem 1.25rem' }}>
      <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }}>
        <div className="sb-avatar">{initial}</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.3rem' }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {userRole === 'MENTEE' ? `with ${otherName}` : `with ${otherName}`}
            </span>
            <span className={`sb-status status-${session.status.toLowerCase()}`}>{session.status}</span>
          </div>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: '0.25rem' }}>
            📅 {new Date(session.scheduledAt).toLocaleString()} · {session.durationMinutes} min
          </div>

          {session.agenda && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: 600 }}>📋 {session.agenda}</div>
          )}

          {session.rejectionReason && (
            <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: '0.25rem' }}>
              Reason: {session.rejectionReason}
            </div>
          )}

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>

            {/* MENTOR: accept/reject pending — no cancel on pending */}
            {userRole === 'MENTOR' && session.status === 'PENDING' && (
              <>
                <button className="btn-primary btn-sm" onClick={() => onAction('accept', session)}>Accept</button>
                <button className="btn-danger btn-sm" onClick={() => onAction('reject', session)}>Reject</button>
              </>
            )}

            {/* MENTOR: accept/reject rescheduled sessions */}
            {userRole === 'MENTOR' && session.status === 'RESCHEDULED' && (
              <>
                <button className="btn-primary btn-sm" onClick={() => onAction('accept', session)}>Accept</button>
                <button className="btn-danger btn-sm" onClick={() => onAction('reject', session)}>Reject</button>
              </>
            )}

            {/* MENTOR: mark complete on confirmed past sessions only */}
            {userRole === 'MENTOR' && session.status === 'CONFIRMED' && isPast && (
              <button className="btn-primary btn-sm" onClick={() => onAction('complete', session)}>
                Mark Complete
              </button>
            )}

            {/* MENTEE: reschedule confirmed upcoming (24hr rule enforced in modal) */}
            {userRole === 'MENTEE' && session.status === 'CONFIRMED' && !isPast && (
              <button className="btn-outline btn-sm" onClick={() => onAction('reschedule', session)}>
                Reschedule
              </button>
            )}

            {/* Cancel — MENTEE can cancel PENDING anytime; CONFIRMED needs 24hr window */}
            {((session.status === 'CONFIRMED' && !isPast) ||
              (userRole === 'MENTEE' && session.status === 'PENDING')) && (
              <button className="btn-ghost btn-sm" onClick={() => onAction('cancel', session)}
                style={{ color: 'var(--danger)', borderColor: 'var(--danger)', background: 'var(--danger-bg)' }}>
                Cancel
              </button>
            )}

            {/* MENTEE: review completed session — disabled if already reviewed */}
            {userRole === 'MENTEE' && session.status === 'COMPLETED' && (
              <div title={session.hasReview ? 'Review already submitted' : 'Leave a review'}>
                <button className="btn-outline btn-sm"
                  onClick={() => !session.hasReview && onAction('review', session)}
                  disabled={session.hasReview}
                  style={{ opacity: session.hasReview ? 0.5 : 1, cursor: session.hasReview ? 'not-allowed' : 'pointer' }}>
                  {session.hasReview ? 'Review Submitted ✓' : 'Leave Review'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main SessionsPage ─────────────────────────────────────────────────────────
export default function SessionsPage() {
  const { user } = useAuth();
  const [sessions,     setSessions]     = useState<SessionDTO[]>([]);
  const [activeTab,    setActiveTab]    = useState('ALL');
  const [loading,      setLoading]      = useState(true);
  const [toast,        setToast]        = useState('');

  // Modal state
  const [rejectModal,     setRejectModal]     = useState<SessionDTO | null>(null);
  const [reviewModal,     setReviewModal]     = useState<SessionDTO | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<SessionDTO | null>(null);
  const [cancelModal,     setCancelModal]     = useState<SessionDTO | null>(null);

  const load = () => {
    if (!user) return;
    setLoading(true);
    getSessionsForUser(user.userId)
      .then(data => setSessions(data as SessionDTO[]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleAction = async (type: string, session: SessionDTO) => {
    try {
      if (type === 'accept')     { await respondToSession(session.id, user!.userId, true); showToast('Session accepted! Mentee has been notified.'); load(); }
      if (type === 'reject')     { setRejectModal(session); }
      if (type === 'cancel')     { setCancelModal(session); }
      if (type === 'complete')   { await completeSession(session.id, user!.userId); showToast('Marked as completed! Mentee can now leave a review.'); load(); }
      if (type === 'review')     { setReviewModal(session); }
      if (type === 'reschedule') { setRescheduleModal(session); }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Action failed. Please try again.');
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectModal) return;
    try {
      await rejectSession(rejectModal.id, reason);
      showToast('Session rejected.');
      setRejectModal(null);
      load();
    } catch { showToast('Failed to reject session.'); }
  };

  const handleCancel = async () => {
    if (!cancelModal) return;
    try {
      await cancelSession(cancelModal.id, user!.userId);
      showToast('Session cancelled. Both parties have been notified.');
      setCancelModal(null);
      load();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to cancel session.');
      setCancelModal(null);
    }
  };

  const filtered = activeTab === 'ALL'
    ? sessions
    : sessions.filter(s => s.status === activeTab);

  const tabCount = (tab: string) => tab === 'ALL' ? sessions.length
    : sessions.filter(s => s.status === tab).length;

  return (
    <div className="sb-page" style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 62px)' }}>
      <div style={{ flex: 1 }}>
        {/* Toast */}
        {toast && (
          <div style={{
            position: 'fixed', top: '4.5rem', right: '1.5rem', zIndex: 2000,
            background: 'var(--text-primary)', color: '#fff',
            padding: '0.65rem 1.25rem', borderRadius: 'var(--radius-md)',
            fontSize: '0.875rem', fontWeight: 500, boxShadow: 'var(--shadow-md)',
          }}>
            {toast}
          </div>
        )}

        {/* Header */}
        <div className="sb-page-header">
          <h1 className="sb-page-title">{user?.role === 'MENTOR' ? 'My Sessions' : 'Sessions'}</h1>
          <p className="sb-page-subtitle">{sessions.length} total sessions</p>
        </div>

        {/* Status tabs */}
        <div className="sb-tabs">
          {STATUS_TABS.map(tab => (
            <button key={tab} className={`sb-tab${activeTab === tab ? ' active' : ''}`}
              onClick={() => setActiveTab(tab)}>
              {tab}
              {tabCount(tab) > 0 && (
                <span style={{
                  marginLeft: '0.3rem', background: activeTab === tab ? 'var(--primary)' : '#64748b',
                  color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: '0.7rem', fontWeight: 700,
                }}>{tabCount(tab)}</span>
              )}
            </button>
          ))}
        </div>

        {/* Sessions list */}
        {loading ? (
          <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="sb-empty">
            <div className="sb-empty-icon">📅</div>
            <div className="sb-empty-title">No {activeTab !== 'ALL' ? activeTab.toLowerCase() : ''} sessions</div>
            <div className="sb-empty-desc">
              {activeTab === 'ALL' ? 'No sessions have been booked yet.' : `No ${activeTab.toLowerCase()} sessions found.`}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filtered.map(s => (
              <SessionCard key={s.id} session={s} userRole={user?.role ?? ''} onAction={handleAction} />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {cancelModal && (
        <CancelConfirmModal session={cancelModal}
          onClose={() => setCancelModal(null)}
          onConfirm={handleCancel} />
      )}
      {rejectModal && (
        <RejectModal session={rejectModal}
          onClose={() => setRejectModal(null)}
          onConfirm={handleReject} />
      )}
      {reviewModal && (
        <ReviewModal session={reviewModal}
          onClose={() => setReviewModal(null)}
          onSubmit={() => { setReviewModal(null); load(); showToast('Review submitted. Thank you!'); }} />
      )}
      {rescheduleModal && (
        <RescheduleModal session={rescheduleModal}
          onClose={() => setRescheduleModal(null)}
          onSuccess={() => { setRescheduleModal(null); load(); showToast('Session rescheduled! Both parties notified.'); }} />
      )}

      <Footer />
    </div>
  );
}