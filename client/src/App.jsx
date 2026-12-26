import { useCallback, useEffect, useState } from 'react';
import { apiFetch, trackVisit } from './lib/api.js';
import AppShell from './components/AppShell.jsx';
import MatchSheet from './components/MatchSheet.jsx';
import HomePage from './pages/HomePage.jsx';
import MatchesPage from './pages/MatchesPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import StatsPage from './pages/StatsPage.jsx';
import InfoPage from './pages/InfoPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

function getInitialRoute() {
  const path = window.location.pathname || '/';
  return path.startsWith('/admin') ? '/admin' : path;
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('turnir_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export default function App() {
  const [route, setRoute] = useState(getInitialRoute);
  const [theme, setTheme] = useState(getInitialTheme);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState('');

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2800);
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch('/api/overview');
      setOverview(res);
      if (res?.settings?.tournament_name) {
        document.title = `${res.settings.tournament_name} — Futbol Turniri`;
      }
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  const navigate = useCallback((path) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('turnir_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Browser back/forward
  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Initial load + gentle auto-refresh every 25s for live scores
  useEffect(() => {
    loadOverview();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOverview();
        setRefreshTick((t) => t + 1);
      }
    }, 25000);
    return () => clearInterval(id);
  }, [loadOverview]);

  // Analytics tracking
  useEffect(() => {
    trackVisit(route);
  }, [route]);

  const handlePublicChange = useCallback(() => {
    loadOverview();
    setRefreshTick((t) => t + 1);
  }, [loadOverview]);

  const liveCount = overview?.liveMatches?.length || 0;

  return (
    <AppShell
      route={route}
      navigate={navigate}
      tournamentName={overview?.settings?.tournament_name}
      currentStage={overview?.settings?.current_stage}
      liveCount={liveCount}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
    >
      {route === '/admin' ? (
        <AdminPage onPublicChange={handlePublicChange} notify={notify} />
      ) : route.startsWith('/matches') ? (
        <MatchesPage onSelectMatch={setSelectedMatch} refreshTick={refreshTick} />
      ) : route.startsWith('/groups') ? (
        <GroupsPage onSelectMatch={setSelectedMatch} refreshTick={refreshTick} />
      ) : route.startsWith('/stats') ? (
        <StatsPage refreshTick={refreshTick} />
      ) : route.startsWith('/info') ? (
        <InfoPage />
      ) : (
        <HomePage
          data={overview}
          loading={loading}
          navigate={navigate}
          onSelectMatch={setSelectedMatch}
        />
      )}

      {selectedMatch && (
        <MatchSheet match={selectedMatch} onClose={() => setSelectedMatch(null)} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </AppShell>
  );
}
