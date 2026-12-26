import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import StandingsCard from '../components/StandingsCard.jsx';
import BracketView from '../components/BracketView.jsx';

export default function GroupsPage({ onSelectMatch, refreshTick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('groups'); // groups | playoff
  const [filterCode, setFilterCode] = useState('ALL');

  useEffect(() => {
    let active = true;
    apiFetch('/api/standings')
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  if (loading && !data) {
    return (
      <div className="page-stack">
        <div className="skeleton" style={{ height: 46, borderRadius: 999 }} />
        <div className="skeleton" style={{ height: 240 }} />
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  const standings = data?.standings || [];
  const visibleGroups =
    filterCode === 'ALL' ? standings : standings.filter((g) => g.code === filterCode);

  return (
    <div className="page-stack">
      <div className="section-head">
        <h1 className="section-title" style={{ fontSize: 20 }}>Guruhlar va Pley-off</h1>
        <span className="section-meta">Har guruhdan 2 jamoa</span>
      </div>

      <div className="segmented" role="tablist">
        <button
          type="button"
          className={`seg-btn${view === 'groups' ? ' active' : ''}`}
          onClick={() => setView('groups')}
        >
          Guruh bosqichi
        </button>
        <button
          type="button"
          className={`seg-btn${view === 'playoff' ? ' active' : ''}`}
          onClick={() => setView('playoff')}
        >
          Pley-off setkasi
        </button>
      </div>

      {view === 'groups' ? (
        <>
          <div className="chip-row">
            <button
              type="button"
              className={`filter-chip${filterCode === 'ALL' ? ' active' : ''}`}
              onClick={() => setFilterCode('ALL')}
            >
              Barcha guruhlar
            </button>
            {standings.map((g) => (
              <button
                key={g.code}
                type="button"
                className={`filter-chip${filterCode === g.code ? ' active' : ''}`}
                onClick={() => setFilterCode(g.code)}
              >
                {g.name}
              </button>
            ))}
          </div>

          <div className={filterCode === 'ALL' ? 'grid-2' : ''}>
            {visibleGroups.map((g) => (
              <StandingsCard key={g.group_id} group={g} />
            ))}
          </div>

          <div className="card card-padded" style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.5 }}>
            <strong>Qisqartmalar:</strong> O‘ — o‘yinlar, G‘ — g‘alaba, D — durang, M — mag‘lubiyat, Gol — urilgan:o‘tkazilgan, ± — to‘plar nisbati, Och — ochko. Yashil chiziq bilan belgilangan dastlabki <strong>2 ta jamoa</strong> chorak finalga chiqadi.
          </div>
        </>
      ) : (
        <BracketView playoffMatches={data?.playoffMatches || []} onSelect={onSelectMatch} />
      )}
    </div>
  );
}
