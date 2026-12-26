import { useEffect, useState } from 'react';
import { Medal } from '@phosphor-icons/react';
import { apiFetch } from '../lib/api.js';
import TeamBadge from '../components/TeamBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function StatsPage({ refreshTick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('scorers');

  useEffect(() => {
    let active = true;
    apiFetch('/api/stats')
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
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  const scorers = data?.topScorers || [];
  const attack = data?.topScoringTeams || [];
  const defense = data?.bestDefenseTeams || [];
  const summary = data?.summary || {};

  return (
    <div className="page-stack">
      <div className="section-head">
        <h1 className="section-title" style={{ fontSize: 21 }}>Statistika</h1>
        <span className="section-meta tabular">Jami {summary.total_goals || 0} gol</span>
      </div>

      <div className="kpi-strip">
        <div className="kpi-tile">
          <div className="kpi-val tabular" style={{ color: 'var(--accent)' }}>{summary.total_goals || 0}</div>
          <div className="kpi-lbl">Jami gol</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular">{summary.avg_goals_per_match ?? 0}</div>
          <div className="kpi-lbl">Gol / o‘yin</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular" style={{ color: 'var(--gold)' }}>
            {summary.total_yellow_cards || 0}
          </div>
          <div className="kpi-lbl">Sariq</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular" style={{ color: 'var(--live)' }}>
            {summary.total_red_cards || 0}
          </div>
          <div className="kpi-lbl">Qizil</div>
        </div>
      </div>

      <div className="segmented" role="tablist">
        <button
          type="button"
          className={`seg-btn${tab === 'scorers' ? ' active' : ''}`}
          onClick={() => setTab('scorers')}
        >
          To‘p urarlar
        </button>
        <button
          type="button"
          className={`seg-btn${tab === 'attack' ? ' active' : ''}`}
          onClick={() => setTab('attack')}
        >
          Eng ko‘p gol
        </button>
        <button
          type="button"
          className={`seg-btn${tab === 'defense' ? ' active' : ''}`}
          onClick={() => setTab('defense')}
        >
          Himoya
        </button>
      </div>

      {tab === 'scorers' && (
        scorers.length === 0 ? (
          <EmptyState
            icon={Medal}
            title="Hozircha to‘p urarlar yo‘q"
            description="Admin paneldan gollar kiritilgach, eng yaxshi hujumchilar shu yerda paydo bo‘ladi."
          />
        ) : (
          <div className="card">
            {scorers.map((s) => (
              <div className="leader-row" key={`${s.team_id}-${s.player_name}`}>
                <span className={`leader-rank tabular${s.rank === 1 ? ' r1' : s.rank === 2 ? ' r2' : ''}`}>
                  {s.rank}
                </span>
                <TeamBadge team={{ short_name: s.team_short, accent_color: s.accent_color }} size={30} />
                <div className="leader-info">
                  <div className="leader-name">{s.player_name}</div>
                  <div className="leader-sub">
                    {s.team_name} · Guruh {s.group_code}
                    {s.penalties > 0 ? ` · ${s.penalties} pen` : ''}
                  </div>
                </div>
                <div className="leader-stat">
                  <div className="leader-val tabular">{s.goals}</div>
                  <div className="leader-unit">gol</div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'attack' && (
        <div className="card">
          {attack.map((t, i) => (
            <div className="leader-row" key={t.team_id}>
              <span className={`leader-rank tabular${i === 0 ? ' r1' : i === 1 ? ' r2' : ''}`}>
                {i + 1}
              </span>
              <TeamBadge team={t} size={30} />
              <div className="leader-info">
                <div className="leader-name">{t.name}</div>
                <div className="leader-sub">
                  {t.group_name} · {t.played} o‘yin · Farq {t.gd > 0 ? `+${t.gd}` : t.gd}
                </div>
              </div>
              <div className="leader-stat">
                <div className="leader-val tabular">{t.gf}</div>
                <div className="leader-unit">urgan</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'defense' && (
        defense.length === 0 ? (
          <EmptyState
            icon={Medal}
            title="Hozircha ma’lumot yetarli emas"
            description="O‘yinlar yakunlangach eng kuchli himoya reytingi shakllanadi."
          />
        ) : (
          <div className="card">
            {defense.map((t, i) => (
              <div className="leader-row" key={t.team_id}>
                <span className={`leader-rank tabular${i === 0 ? ' r1' : i === 1 ? ' r2' : ''}`}>
                  {i + 1}
                </span>
                <TeamBadge team={t} size={30} />
                <div className="leader-info">
                  <div className="leader-name">{t.name}</div>
                  <div className="leader-sub">
                    {t.group_name} · {t.played} o‘yin · O‘rtacha {(t.ga / Math.max(1, t.played)).toFixed(2)} / o‘yin
                  </div>
                </div>
                <div className="leader-stat">
                  <div className="leader-val tabular">{t.ga}</div>
                  <div className="leader-unit">o‘tkazgan</div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
