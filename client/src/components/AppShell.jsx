import {
  House,
  CalendarBlank,
  Trophy,
  Medal,
  Info,
  Sun,
  Moon,
  ShieldCheck,
  SoccerBall,
} from '@phosphor-icons/react';

const NAV_ITEMS = [
  { key: 'home', path: '/', label: 'Bosh', icon: House },
  { key: 'matches', path: '/matches', label: 'O‘yinlar', icon: CalendarBlank },
  { key: 'groups', path: '/groups', label: 'Guruhlar', icon: Trophy },
  { key: 'stats', path: '/stats', label: 'Top', icon: Medal },
  { key: 'info', path: '/info', label: 'Info', icon: Info },
];

export default function AppShell({
  route,
  navigate,
  tournamentName,
  currentStage,
  liveCount = 0,
  theme,
  onToggleTheme,
  children,
}) {
  const isAdmin = route === '/admin';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand-btn" onClick={() => navigate('/')} type="button">
            <span className="brand-mark" aria-hidden="true">
              <SoccerBall size={20} weight="fill" />
            </span>
            <span className="brand-copy">
              <span className="brand-title">{tournamentName || 'Qishloq Kubogi'}</span>
              <span className="brand-sub">{isAdmin ? 'Admin boshqaruv paneli' : currentStage || 'Guruh bosqichi'}</span>
            </span>
          </button>

          <div className="topbar-actions">
            {liveCount > 0 && !isAdmin && (
              <button
                type="button"
                className="live-chip-top"
                onClick={() => navigate('/')}
                title="Jonli o‘yin"
              >
                <span className="live-dot" />
                <span>{liveCount} Live</span>
              </button>
            )}

            <button
              type="button"
              className="icon-pill-btn"
              onClick={onToggleTheme}
              aria-label="Mavzuni o‘zgartirish"
              title={theme === 'dark' ? 'Yorug‘ rejim' : 'Qorong‘i rejim'}
            >
              {theme === 'dark' ? <Sun size={19} weight="duotone" /> : <Moon size={19} weight="duotone" />}
            </button>

            <button
              type="button"
              className={`icon-pill-btn${isAdmin ? ' active' : ''}`}
              onClick={() => navigate(isAdmin ? '/' : '/admin')}
              aria-label="Admin panel"
              title={isAdmin ? 'Saytga qaytish' : 'Admin panel'}
            >
              <ShieldCheck size={19} weight={isAdmin ? 'fill' : 'duotone'} />
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">{children}</main>

      {!isAdmin && (
        <nav className="tabbar-wrap" aria-label="Asosiy menyu">
          <div className="tabbar">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.path === '/' ? route === '/' : route.startsWith(item.path);
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`tab-item${active ? ' active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <Icon size={21} weight={active ? 'fill' : 'regular'} />
                  {item.key === 'matches' && liveCount > 0 && <span className="tab-dot" />}
                  <span className="tab-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
