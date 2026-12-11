import { useCallback, useEffect, useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { useTheme } from './hooks/useTheme';
import { Header } from './components/Header';
import { MobileTabs } from './components/MobileTabs';
import { Footer } from './components/Footer';
import { SeriesModal } from './components/SeriesModal';
import { AdminModal } from './components/AdminModal';
import { HomeView as HomePage } from './pages/HomePage';
import { DonghuaView as DonghuaPage } from './pages/DonghuaPage';
import { DiscoverView as DiscoverPage } from './pages/DiscoverPage';
import { ScheduleView as SchedulePage } from './pages/SchedulePage';
import { MyListView as MyListPage } from './pages/MyListPage';
import { WatchView as WatchPage } from './pages/WatchPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { NotFoundPage } from './pages/NotFoundPage';

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const isWatchRoute = location.pathname.startsWith('/watch/');
  const isAuthRoute =
    location.pathname === '/login' || location.pathname === '/signup';

  useEffect(() => {
    if (!isWatchRoute) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, isWatchRoute]);

  const handleSearchChange = useCallback(
    (q) => {
      setSearchQuery(q);
      if (q && location.pathname !== '/discover') {
        navigate('/discover');
      }
    },
    [location.pathname, navigate]
  );

  const handleWatch = useCallback(
    (seriesId, episodeNumber) => {
      navigate(`/watch/${seriesId}/${episodeNumber}`);
    },
    [navigate]
  );

  return (
    <>
      {!isAuthRoute && (
        <>
          <Header
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
          <MobileTabs />
        </>
      )}

      <main id="top">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/donghua" element={<DonghuaPage />} />
          <Route
            path="/discover"
            element={
              <DiscoverPage searchQuery={searchQuery} onClearSearch={() => setSearchQuery('')} />
            }
          />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/mylist" element={<MyListPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/watch/:seriesId/:episodeNumber"
            element={
              <WatchPage
                onBack={() => navigate('/')}
                onSelectEpisode={handleWatch}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      {!isAuthRoute && <Footer />}

      <SeriesModal onWatch={handleWatch} />
      <AdminModal />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
