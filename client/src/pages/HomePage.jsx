import { useEffect, useState } from 'react';
import {
  CaretRight,
  MapPin,
  MegaphoneSimple,
  Timer,
  SoccerBall,
  Flame,
} from '@phosphor-icons/react';
import TeamBadge from '../components/TeamBadge.jsx';
import MatchRow from '../components/MatchCard.jsx';
import StandingsCard from '../components/StandingsCard.jsx';
import {
  formatUzDate,
  getCountdownParts,
  getMatchTeamLabel,
  getStageLabel,
} from '../lib/format.js';

function HeroMatchCard({ match, isLive, onSelect }) {
  const [countdown, setCountdown] = useState(() =>
    !isLive && match ? getCountdownParts(match.match_date, match.match_time) : null
  );

  useEffect(() => {
    if (isLive || !match) return;
    const tick = () => setCountdown(getCountdownParts(match.match_date, match.match_time));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isLive, match]);

  if (!match) {
    return (
      <div className="hero-card" style={{ cursor: 'default' }}>
        <div className="hero-top">
          <span className="hero-badge">Turnir yakunlandi</span>
        </div>
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '16px 0' }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Barcha o‘yinlar o‘tkazildi</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.82)', marginTop: 6 }}>
            Natijalar va to‘p urarlar jadvalini ko‘rishingiz mumkin
          </div>
        </div>
      </div>
    );
  }

  const goalEvents = (match.events || []).filter(
    (e) => e.event_type === 'goal' || e.event_type === 'penalty'
  );

  return (
    <div
      className="hero-card"
      onClick={() => onSelect?.(match)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect?.(match);
      }}
    >
      <div className="hero-top">
        <span className={`hero-badge${isLive ? ' live' : ''}`}>
          {isLive ? (
            <>
              <span className="live-dot" />
              <span>{match.live_minute ? `JONLI · ${match.live_minute}′` : 'HOZIR JONLI'}</span>
            </>
          ) : (
            <>
              <Timer size={14} weight="fill" />
              <span>Keyingi o‘yin</span>
            </>
          )}
        </span>
        <span className="hero-stage">{getStageLabel(match)}</span>
      </div>

      <div className="hero-matchup">
        <div className="hero-team">
          <TeamBadge team={match.home_team} placeholder={match.home_placeholder} size={52} onDark />
          <div className="hero-team-name">{getMatchTeamLabel(match, 'home')}</div>
        </div>

        <div className="hero-center">
          {isLive ? (
            <>
              <div className="hero-score tabular">
                {match.home_score ?? 0}:{match.away_score ?? 0}
              </div>
              <div className="hero-sublabel">
                {match.live_minute ? `${match.live_minute} / 30 daq` : '2 × 15 daq'}
              </div>
            </>
          ) : (
            <>
              <div className="hero-time tabular">{match.match_time}</div>
              <div className="hero-sublabel">{formatUzDate(match.match_date, false)}</div>
            </>
          )}
        </div>

        <div className="hero-team">
          <TeamBadge team={match.away_team} placeholder={match.away_placeholder} size={52} onDark />
          <div className="hero-team-name">{getMatchTeamLabel(match, 'away')}</div>
        </div>
      </div>

      <div className="hero-bottom">
        {isLive && goalEvents.length > 0 ? (
          <div className="hero-scorers">
            {goalEvents.slice(-3).map((ev) => (
              <span key={ev.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <SoccerBall size={13} weight="fill" /> {ev.player_name} {ev.minute ? `${ev.minute}′` : ''}
              </span>
            ))}
          </div>
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
            <MapPin size={14} weight="fill" />
            {match.venue || '48-maktab, Stadium'}
          </span>
        )}

        {!isLive && countdown && !countdown.started && (
          <div className="countdown-grid tabular" aria-label="Boshlanishigacha qolgan vaqt">
            {countdown.days > 0 && <span className="cd-pill">{countdown.days}k</span>}
            <span className="cd-pill">{String(countdown.hours).padStart(2, '0')}s</span>
            <span className="cd-pill">{String(countdown.minutes).padStart(2, '0')}d</span>
            <span className="cd-pill">{String(countdown.seconds).padStart(2, '0')}</span>
          </div>
        )}

        {isLive && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontWeight: 700, whiteSpace: 'nowrap' }}>
            Batafsil <CaretRight size={14} weight="bold" />
          </span>
        )}
      </div>
    </div>
  );
}

export default function HomePage({ data, loading, navigate, onSelectMatch }) {
  const [selectedGroup, setSelectedGroup] = useState('A');

  if (loading && !data) {
    return (
      <div className="page-stack">
        <div className="skeleton" style={{ height: 220 }} />
        <div className="kpi-strip">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 68, borderRadius: 18 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 260 }} />
      </div>
    );
  }

  if (!data) return null;

  const {
    settings = {},
    summary = {},
    liveMatches = [],
    nextMatch = null,
    upcomingPreview = [],
    recentResults = [],
    standings = [],
    topScorers = [],
    topScoringTeams = [],
  } = data;

  const heroMatch = liveMatches[0] || nextMatch;
  const heroIsLive = liveMatches.length > 0;
  const activeGroup =
    standings.find((g) => g.code === selectedGroup) || standings[0] || null;

  return (
    <div className="page-stack">
      {/* Live or Next Match Hero */}
      <HeroMatchCard match={heroMatch} isLive={heroIsLive} onSelect={onSelectMatch} />

      {/* Additional live matches if more than one */}
      {liveMatches.length > 1 && (
        <div className="section-block">
          <div className="section-head">
            <h2 className="section-title">Boshqa jonli o‘yinlar</h2>
          </div>
          <div className="card">
            {liveMatches.slice(1).map((m) => (
              <MatchRow key={m.id} match={m} onSelect={onSelectMatch} />
            ))}
          </div>
        </div>
      )}

      {/* Tournament KPI Strip */}
      <div className="kpi-strip">
        <div className="kpi-tile">
          <div className="kpi-val tabular">{summary.total_teams || 0}</div>
          <div className="kpi-lbl">Jamoalar</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular" style={{ color: 'var(--accent)' }}>
            {summary.finished_matches || 0}/{summary.total_matches || 0}
          </div>
          <div className="kpi-lbl">O‘yinlar</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular" style={{ color: 'var(--live)' }}>
            {summary.total_goals || 0}
          </div>
          <div className="kpi-lbl">Gollar</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-val tabular">{settings.match_duration?.replace(' daqiqa', '') || '2 × 15'}</div>
          <div className="kpi-lbl">Taym (daq)</div>
        </div>
      </div>

      {/* Subtle announcement banner */}
      {settings.announcement && (
        <div className="notice-pill">
          <MegaphoneSimple size={18} weight="duotone" className="notice-icon" />
          <span>{settings.announcement}</span>
        </div>
      )}

      {/* Group stage compact switcher */}
      {standings.length > 0 && (
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">Guruh bosqichi</h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => navigate('/groups')}
            >
              Hammasi <CaretRight size={13} weight="bold" />
            </button>
          </div>

          <div className="segmented" role="tablist">
            {standings.map((g) => (
              <button
                key={g.code}
                type="button"
                role="tab"
                aria-selected={selectedGroup === g.code}
                className={`seg-btn${selectedGroup === g.code ? ' active' : ''}`}
                onClick={() => setSelectedGroup(g.code)}
              >
                {g.name}
              </button>
            ))}
          </div>

          {activeGroup && <StandingsCard group={activeGroup} compact />}
        </section>
      )}

      {/* Upcoming matches preview */}
      {upcomingPreview.length > 0 && (
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">Yaqin o‘yinlar</h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => navigate('/matches')}
            >
              Taqvim <CaretRight size={13} weight="bold" />
            </button>
          </div>
          <div className="card">
            {upcomingPreview.map((m) => (
              <MatchRow key={m.id} match={m} onSelect={onSelectMatch} showDate />
            ))}
          </div>
        </section>
      )}

      {/* Top Scorers & Top Scoring Teams */}
      <div className="grid-2">
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Flame size={17} weight="fill" color="var(--gold-deep)" /> To‘p urarlar
            </h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => navigate('/stats')}
            >
              To‘liq <CaretRight size={13} weight="bold" />
            </button>
          </div>
          <div className="card">
            {topScorers.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--ink-3)' }}>
                Gollar kiritilgandan so‘ng chiqadi
              </div>
            ) : (
              topScorers.slice(0, 4).map((s) => (
                <div className="leader-row" key={`${s.team_id}-${s.player_name}`}>
                  <span className={`leader-rank tabular${s.rank === 1 ? ' r1' : s.rank === 2 ? ' r2' : ''}`}>
                    {s.rank}
                  </span>
                  <div className="leader-info">
                    <div className="leader-name">{s.player_name}</div>
                    <div className="leader-sub">{s.team_name}</div>
                  </div>
                  <div className="leader-stat">
                    <div className="leader-val tabular">{s.goals}</div>
                    <div className="leader-unit">gol</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">Serhosil jamoalar</h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => navigate('/stats')}
            >
              To‘liq <CaretRight size={13} weight="bold" />
            </button>
          </div>
          <div className="card">
            {topScoringTeams.slice(0, 4).map((t, idx) => (
              <div className="leader-row" key={t.team_id}>
                <span className={`leader-rank tabular${idx === 0 ? ' r1' : idx === 1 ? ' r2' : ''}`}>
                  {idx + 1}
                </span>
                <TeamBadge team={t} size={28} />
                <div className="leader-info">
                  <div className="leader-name">{t.name}</div>
                  <div className="leader-sub">
                    {t.played} o‘yin · {t.gf}:{t.ga}
                  </div>
                </div>
                <div className="leader-stat">
                  <div className="leader-val tabular">{t.gf}</div>
                  <div className="leader-unit">gol</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent results */}
      {recentResults.length > 0 && (
        <section className="section-block">
          <div className="section-head">
            <h2 className="section-title">So‘nggi natijalar</h2>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => navigate('/matches')}
            >
              Barchasi <CaretRight size={13} weight="bold" />
            </button>
          </div>
          <div className="card">
            {recentResults.slice(0, 4).map((m) => (
              <MatchRow key={m.id} match={m} onSelect={onSelectMatch} showDate />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
