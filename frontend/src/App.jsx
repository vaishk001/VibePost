import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Box, CircularProgress } from '@mui/material';
import { AppThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ComposerProvider } from './context/ComposerContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { FeedPage } from './pages/FeedPage';
import { ExplorePage } from './pages/ExplorePage';
import { ProfilePage } from './pages/ProfilePage';
import { PostDetailPage } from './pages/PostDetailPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { NotFoundPage } from './pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        const status = error?.response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: 0,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();
  if (isInitializing) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100dvh' }}>
        <CircularProgress size={28} />
      </Box>
    );
  }
  if (isAuthenticated) {
    return <Navigate to={location.state?.from || '/'} replace />;
  }
  return children;
}

function ProfileRedirect() {
  const { user, isAuthenticated, isInitializing } = useAuth();
  if (isInitializing) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }
  if (isAuthenticated && user?.username) {
    return <Navigate to={`/u/${encodeURIComponent(user.username)}`} replace />;
  }
  return <Navigate to="/login" state={{ from: '/profile' }} replace />;
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <ComposerProvider>
                <BrowserRouter>
                  <ScrollToTop />
                  <Routes>
                    {/* Full-screen split auth routes */}
                    <Route
                      path="/login"
                      element={
                        <GuestOnlyRoute>
                          <LoginPage />
                        </GuestOnlyRoute>
                      }
                    />
                    <Route
                      path="/signup"
                      element={
                        <GuestOnlyRoute>
                          <SignupPage />
                        </GuestOnlyRoute>
                      }
                    />

                    {/* Main responsive 3-column social shell */}
                    <Route element={<AppShell />}>
                      <Route path="/" element={<FeedPage />} />
                      <Route path="/explore" element={<ExplorePage />} />
                      <Route path="/profile" element={<ProfileRedirect />} />
                      <Route path="/u/:username" element={<ProfilePage />} />
                      <Route path="/posts/:postId" element={<PostDetailPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </BrowserRouter>
              </ComposerProvider>
            </AuthProvider>
          </ToastProvider>
        </AppThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

