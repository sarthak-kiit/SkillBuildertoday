// pages/MentorsPage.tsx
// US05 + US06: filter by industry + skill with multiple selection
// + availability-based filter + search history
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { getAllMentors, addFavorite, removeFavorite, getFavorites } from '../services/api';
import { MentorProfile } from '../types';
import MentorCard from '../components/MentorCard';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

const INDUSTRIES = [
  'Technology', 'FinTech', 'Cloud Computing', 'E-Commerce',
  'Healthcare', 'Education', 'Data Science', 'Consulting', 'Startups',
];

const SKILLS = [
  'Java', 'Spring Boot', 'React', 'Angular', 'AWS', 'Docker',
  'Kubernetes', 'TypeScript', 'Python', 'Microservices',
  'Hibernate', 'Kafka', 'Apache Spark', 'BigQuery', 'Terraform', 'CSS3',
];

const SORT_OPTIONS = [
  { value: 'rating',     label: 'Top Rated' },
  { value: 'sessions',   label: 'Most Sessions' },
  { value: 'experience', label: 'Most Experienced' },
];

const DAYS_OF_WEEK = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY'];
const DAY_LABELS: Record<string, string> = {
  MONDAY:'Mon', TUESDAY:'Tue', WEDNESDAY:'Wed', THURSDAY:'Thu',
  FRIDAY:'Fri', SATURDAY:'Sat', SUNDAY:'Sun',
};
const SEARCH_HISTORY_KEY = 'mentors-search-history';

function getSearchHistory(): string[] {
  try { return JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) ?? '[]'); } catch { return []; }
}
function addSearchHistory(query: string) {
  if (!query.trim()) return;
  const history = getSearchHistory().filter(h => h !== query);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify([query, ...history].slice(0, 7)));
}

export default function MentorsPage() {
  const { user } = useAuth();
  const [mentors,  setMentors]  = useState<MentorProfile[]>([]);
  const [filtered, setFiltered] = useState<MentorProfile[]>([]);
  const [search,   setSearch]   = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [selectedSkills,     setSelectedSkills]     = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [sortBy,   setSortBy]   = useState<'rating' | 'sessions' | 'experience'>('rating');
  const [loading,  setLoading]  = useState(true);
  const [favIds,   setFavIds]   = useState<Set<number>>(new Set());
  const [showHistory, setShowHistory] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(getSearchHistory);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getAllMentors()
      .then(data => { setMentors(data); setFiltered(data); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user?.role === 'MENTEE') {
      getFavorites(user.userId)
        .then((list: MentorProfile[]) => setFavIds(new Set(list.map(f => f.userId))))
        .catch(() => {});
    }
  }, [user]);

  // Close search history on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowHistory(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleToggleFav = async (mentorUserId: number, currentlyFav: boolean) => {
    if (!user) return;
    try {
      if (currentlyFav) {
        await removeFavorite(user.userId, mentorUserId);
        setFavIds(prev => { const s = new Set(prev); s.delete(mentorUserId); return s; });
      } else {
        await addFavorite(user.userId, mentorUserId);
        setFavIds(prev => new Set([...prev, mentorUserId]));
      }
    } catch { /* silent */ }
  };

  const commitSearch = (q: string) => {
    addSearchHistory(q);
    setSearchHistory(getSearchHistory());
    setSearch(q);
    setSearchInput(q);
    setShowHistory(false);
  };

  const toggleIndustry = (ind: string) =>
    setSelectedIndustries(prev => prev.includes(ind) ? prev.filter(i => i !== ind) : [...prev, ind]);

  const toggleSkill = (skill: string) =>
    setSelectedSkills(prev => prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]);

  const clearAll = () => {
    setSelectedIndustries([]);
    setSelectedSkills([]);
    setSearch('');
    setSearchInput('');
    setSelectedDay('');
  };

  const applyFilters = useCallback(() => {
    let result = [...mentors];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(m =>
        m.fullName.toLowerCase().includes(q) ||
        m.headline?.toLowerCase().includes(q) ||
        m.company?.toLowerCase().includes(q) ||
        m.skills?.some(s => s.skillName.toLowerCase().includes(q)) ||
        m.industries?.some(i => i.toLowerCase().includes(q))
      );
    }

    if (selectedIndustries.length > 0)
      result = result.filter(m => m.industries?.some(i => selectedIndustries.includes(i)));

    if (selectedSkills.length > 0)
      result = result.filter(m => m.skills?.some(s => selectedSkills.includes(s.skillName)));

    // Availability filter: mentor must have availability on the selected day
    if (selectedDay) {
      result = result.filter(m =>
        m.availabilities?.some(a => a.dayOfWeek === selectedDay)
      );
    }

    // Relevance sort when filters active
    if (selectedIndustries.length > 0 || selectedSkills.length > 0) {
      result.sort((a, b) => {
        const aScore = (a.industries?.filter(i => selectedIndustries.includes(i)).length ?? 0)
                     + (a.skills?.filter(s => selectedSkills.includes(s.skillName)).length ?? 0);
        const bScore = (b.industries?.filter(i => selectedIndustries.includes(i)).length ?? 0)
                     + (b.skills?.filter(s => selectedSkills.includes(s.skillName)).length ?? 0);
        return bScore !== aScore ? bScore - aScore : b.averageRating - a.averageRating;
      });
    } else {
      result.sort((a, b) =>
        sortBy === 'rating'     ? b.averageRating - a.averageRating :
        sortBy === 'sessions'   ? b.totalSessions - a.totalSessions :
        (b.yearsOfExperience ?? 0) - (a.yearsOfExperience ?? 0)
      );
    }

    setFiltered(result);
  }, [mentors, search, selectedIndustries, selectedSkills, selectedDay, sortBy]);

  useEffect(() => { applyFilters(); }, [applyFilters]);

  const hasFilters = selectedIndustries.length > 0 || selectedSkills.length > 0
    || search.trim() !== '' || selectedDay !== '';

  return (
    <div className="sb-page">

      {/* Page header */}
      <div className="sb-page-header">
        <h1 className="sb-page-title">Browse Mentors</h1>
        <p className="sb-page-subtitle">
          {loading ? 'Loadingâ€¦' : `${filtered.length} mentor${filtered.length !== 1 ? 's' : ''} found`}
          {hasFilters && ' with current filters'}
        </p>
      </div>

      <div className="sb-sidebar-layout">

        {/* â”€â”€ Sidebar: filters â”€â”€ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* Search with history */}
          <div className="sb-card" style={{ padding: '1rem' }}>
            <div ref={searchRef} style={{ position: 'relative' }}>
              <div className="sb-search-wrap">

                <input className="sb-input" type="text" placeholder="Search name, skill, companyâ€¦"
                  value={searchInput}
                  onChange={e => { setSearchInput(e.target.value); setSearch(e.target.value); }}
                  onFocus={() => setShowHistory(true)}
                  onKeyDown={e => { if (e.key === 'Enter') commitSearch(searchInput); }}
                />
              </div>
              {showHistory && searchHistory.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
                  background: 'var(--bg-white)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-md)',
                  marginTop: 4, overflow: 'hidden',
                }}>
                  <div style={{ padding: '0.4rem 0.75rem', fontSize: '0.68rem', color: 'var(--text-muted)',
                    fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.3px',
                    borderBottom: '1px solid var(--border)' }}>Recent searches</div>
                  {searchHistory.map(h => (
                    <div key={h} onClick={() => commitSearch(h)} style={{
                      padding: '0.5rem 0.75rem', cursor: 'pointer', fontSize: '0.82rem',
                      color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <span style={{ color: 'var(--text-muted)' }}>ðŸ•’</span> {h}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sort */}
          <div className="sb-card" style={{ padding: '1rem' }}>
            <label className="sb-label" style={{ marginBottom: '0.6rem' }}>Sort by</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {SORT_OPTIONS.map(opt => (
                <button key={opt.value} onClick={() => setSortBy(opt.value as any)}
                  style={{
                    padding: '0.45rem 0.75rem', borderRadius: 'var(--radius-sm)',
                    border: sortBy === opt.value ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                    background: sortBy === opt.value ? 'var(--primary-light)' : 'var(--bg-white)',
                    color: sortBy === opt.value ? 'var(--primary)' : 'var(--text-secondary)',
                    fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
                    fontFamily: "'Inter', sans-serif", textAlign: 'left',
                  }}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Availability filter (day of week) */}
          <div className="sb-card" style={{ padding: '1rem' }}>
            <label className="sb-label" style={{ marginBottom: '0.6rem' }}>Available on</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
              {DAYS_OF_WEEK.map(day => (
                <button key={day} onClick={() => setSelectedDay(d => d === day ? '' : day)} style={{
                  padding: '0.3rem 0.6rem', borderRadius: 999, fontSize: '0.75rem', cursor: 'pointer',
                  border: selectedDay === day ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                  background: selectedDay === day ? 'var(--primary-light)' : 'var(--bg-subtle)',
                  color: selectedDay === day ? 'var(--primary)' : 'var(--text-secondary)',
                  fontWeight: selectedDay === day ? 700 : 400, fontFamily: 'Inter,sans-serif',
                }}>
                  {DAY_LABELS[day]}
                </button>
              ))}
            </div>
          </div>

          {/* Industry filter */}
          <div className="sb-card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <label className="sb-label" style={{ margin: 0 }}>Industry</label>
              {selectedIndustries.length > 0 && (
                <span className="sb-tag" style={{ margin: 0, fontSize: '0.7rem', cursor: 'default' }}>
                  {selectedIndustries.length} selected
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 0 }}>
              {INDUSTRIES.map(i => (
                <span key={i} className={`filter-pill${selectedIndustries.includes(i) ? ' active' : ''}`}
                  onClick={() => toggleIndustry(i)}>
                  {i}
                </span>
              ))}
            </div>
          </div>

          {/* Skill filter */}
          <div className="sb-card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
              <label className="sb-label" style={{ margin: 0 }}>Skills</label>
              {selectedSkills.length > 0 && (
                <span className="sb-tag" style={{ margin: 0, fontSize: '0.7rem', cursor: 'default' }}>
                  {selectedSkills.length} selected
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 0 }}>
              {SKILLS.map(s => (
                <span key={s} className={`filter-pill${selectedSkills.includes(s) ? ' active' : ''}`}
                  onClick={() => toggleSkill(s)}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Clear filters */}
          {hasFilters && (
            <button className="btn-ghost btn-full" onClick={clearAll}
              style={{ fontSize: '0.82rem' }}>
              Clear all filters
            </button>
          )}
        </div>

        {/* â”€â”€ Main: mentor grid â”€â”€ */}
        <div>
          {loading ? (
            <div className="sb-spinner-wrap"><div className="sb-spinner" /></div>
          ) : filtered.length === 0 ? (
            <div className="sb-empty">
              <div className="sb-empty-icon">ðŸ”</div>
              <div className="sb-empty-title">No mentors match your filters</div>
              <div className="sb-empty-desc">Try adjusting your search or removing some filters.</div>
              <button className="btn-ghost" style={{ marginTop: '1rem' }} onClick={clearAll}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="mentor-grid">
              {filtered.map(m => (
                <MentorCard key={m.id} mentor={m}
                  isFav={favIds.has(m.userId)}
                  onToggleFav={user?.role === 'MENTEE' ? handleToggleFav : undefined} />
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
