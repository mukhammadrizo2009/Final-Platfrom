import { useEffect, useMemo, useState } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { apiFetch } from '../lib/api.js';
import { formatUzDate } from '../lib/format.js';
import MatchRow from '../components/MatchCard.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function MatchesPage({ onSelectMatch, refreshTick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [groupFilter, setGroupFilter] = useState('all');

  useEffect(() => {
    let active = true;
    apiFetch('/api/matches')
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

  const groupedByDate = useMemo(() => {
    if (!data?.matches) return [];
    let list = data.matches.filter((m) => {
      if (tab === 'upcoming') return m.status === 'scheduled' || m.status === 'live';
      if (tab === 'finished') return m.status === 'finished';
      return true;
    });

    if (groupFilter === 'playoff') {
      list = list.filter((m) => m.stage !== 'group');
    } else if (groupFilter !== 'all') {
      list = list.filter((m) => m.group_code === groupFilter);
    }

    const sorted = [...list].sort((a, b) => {
      const ka = `${a.match_date}T${a.match_time}`;
      const kb = `${b.match_date}T${b.match_time}`;
      return tab === 'finished' ? kb.localeCompare(ka) : ka.localeCompare(kb);
    });

    const buckets = new Map();
    for (const m of sorted) {
      if (!buckets.has(m.match_date)) buckets.set(m.match_date, []);
      buckets.get(m.match_date).push(m);
    }
    return [...buckets.entries()];
  }, [data, tab, groupFilter]);

  if (loading && !data) {
    return (
      <div className="page-stack">
        <div className="skeleton" style={{ height: 46, borderRadius: 999 }} />
        <div className="skeleton" style={{ height: 220 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="section-head">
        <h1 className="section-title" style={{ fontSize: 21 }}>O‘yinlar taqvimi</h1>
        <span className="section-meta tabular">
          {data?.summary?.finished_matches || 0} / {data?.summary?.total_matches || 0} tugagan
        </span>
      </div>

      <div className="segmented" role="tablist">
        <button
          type="button"
          className={`seg-btn${tab === 'upcoming' ? ' active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          Keyingi o‘yinlar
        </button>
        <button
          type="button"
          className={`seg-btn${tab === 'finished' ? ' active' : ''}`}
          onClick={() => setTab('finished')}
        >
          Bo‘lib o‘tgan
        </button>
        <button
          type="button"
          className={`seg-btn${tab === 'all' ? ' active' : ''}`}
          onClick={() => setTab('all')}
        >
          Hammasi
        </button>
      </div>

      <div className="chip-row">
        <button
          type="button"
          className={`filter-chip${groupFilter === 'all' ? ' active' : ''}`}
          onClick={() => setGroupFilter('all')}
        >
          Barchasi
        </button>
        {(data?.groups || []).map((g) => (
          <button
            key={g.code}
            type="button"
            className={`filter-chip${groupFilter === g.code ? ' active' : ''}`}
            onClick={() => setGroupFilter(g.code)}
          >
            {g.name}
          </button>
        ))}
        <button
          type="button"
          className={`filter-chip${groupFilter === 'playoff' ? ' active' : ''}`}
          onClick={() => setGroupFilter('playoff')}
        >
          Pley-off
        </button>
      </div>

      {groupedByDate.length === 0 ? (
        <EmptyState
          icon={CalendarBlank}
          title="O‘yinlar topilmadi"
          description="Tanlangan filtr bo‘yicha hozircha uchrashuv yo‘q."
        />
      ) : (
        groupedByDate.map(([dateStr, matches]) => (
          <section className="section-block" key={dateStr}>
            <div className="date-header">
              <span>{formatUzDate(dateStr)}</span>
              <span className="tabular">{matches.length} o‘yin</span>
            </div>
            <div className="card">
              <div className="match-group-list">
                {matches.map((m) => (
                  <MatchRow key={m.id} match={m} onSelect={onSelectMatch} />
                ))}
              </div>
            </div>
          </section>
        ))
      )}
    </div>
  );
}
