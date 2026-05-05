import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import LandingPage from './pages/LandingPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import MentorsPage from './pages/MentorsPage';
import MentorDetailPage from './pages/MentorDetailPage';
import SessionsPage from './pages/SessionsPage';
import FavoritesPage from './pages/FavoritesPage';
import MenteeProfileBuilderPage from './pages/MenteeProfileBuilderPage';
import MentorProfileBuilderPage from './pages/MentorProfileBuilderPage';
import MyReviewsPage from './pages/MyReviewsPage';
import ProgressPage from './pages/ProgressPage';
import AdminAnalyticsPage from './pages/AdminAnalyticsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import FeedbackPage from './pages/FeedbackPage';
import AdminFeedbackPage from './pages/AdminFeedbackPage';
import MentorAnalyticsPage from './pages/MentorAnalyticsPage';
import './App.css';

export const ThemeContext = React.createContext<{ dark: boolean; toggle: () => void }>({ dark: false, toggle: () => {} });

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  return user ? <>{children}</> : <Navigate to="/login" replace />;
};

const MenteeOnlyRoute = ({ children, allowMentor }: { children: React.ReactNode; allowMentor?: boolean }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/dashboard" replace />;
  if (!allowMentor && user.role !== 'MENTEE') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  return !user ? <>{children}</> : <Navigate to="/dashboard" replace />;
};

function AppRoutes() {
  const { user } = useAuth();
  return (
    <>
      {user && <Navbar />}
      <div style={{ paddingTop: user ? '62px' : '0px', minHeight: '100vh' }}>
        <Routes>
          {/* Landing / public routes */}
          <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
          <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

          {/* Protected routes */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/mentors" element={<MenteeOnlyRoute><MentorsPage /></MenteeOnlyRoute>} />
          <Route path="/mentors/:id" element={<MenteeOnlyRoute><MentorDetailPage /></MenteeOnlyRoute>} />
          <Route path="/sessions" element={<MenteeOnlyRoute allowMentor><SessionsPage /></MenteeOnlyRoute>} />
          <Route path="/favorites" element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} />
          <Route path="/profile/mentee" element={<ProtectedRoute><MenteeProfileBuilderPage /></ProtectedRoute>} />
          <Route path="/profile/build" element={<ProtectedRoute><MentorProfileBuilderPage /></ProtectedRoute>} />
          <Route path="/progress" element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
          <Route path="/mentor/reviews" element={<ProtectedRoute><MyReviewsPage /></ProtectedRoute>} />
          <Route path="/mentor/analytics" element={<ProtectedRoute><MentorAnalyticsPage /></ProtectedRoute>} />
          <Route path="/feedback" element={<MenteeOnlyRoute allowMentor><FeedbackPage /></MenteeOnlyRoute>} />
          <Route path="/admin/feedback" element={<ProtectedRoute><AdminFeedbackPage /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute><AdminAnalyticsPage /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute><AdminUsersPage /></ProtectedRoute>} />

          {/* Fallback redirects */}
          <Route path="*" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  );
}

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return (
    <ThemeContext.Provider value={{ dark, toggle: () => setDark(d => !d) }}>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeContext.Provider>
  );
}