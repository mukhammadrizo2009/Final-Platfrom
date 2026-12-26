import { X, MapPin, CalendarBlank, Clock, SoccerBall, User } from '@phosphor-icons/react';
import TeamBadge from './TeamBadge.jsx';
import { formatUzDate, getMatchTeamLabel, getStageLabel } from '../lib/format.js';

export default function MatchSheet({ match, onClose }) {
  if (!match) return null;
  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const events = match.events || [];

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div>
            <div style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 600 }}>
              {getStageLabel(match)}
            </div>
            <h3 className="sheet-title">O‘yin tafsilotlari</h3>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onClose}
            aria-label="Yopish"
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        {/* Score hero block */}
        <div
          style={{
            borderRadius: 22,
            padding: '20px 14px',
            background: 'var(--surface-muted)',
            marginBottom: 16,
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 12 }}>
            {isLive ? (
              <span className="badge-soft live">
                <span className="live-dot" />
                {match.live_minute ? `${match.live_minute}′ · Jonli` : 'Jonli o‘yin'}
              </span>
            ) : isFinished ? (
              <span className="badge-soft accent">Yakunlangan</span>
            ) : (
              <span className="badge-soft">Rejadagi o‘yin</span>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
              <TeamBadge team={match.home_team} placeholder={match.home_placeholder} size={48} />
              <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.2 }}>
                {getMatchTeamLabel(match, 'home')}
              </div>
            </div>

            <div style={{ textAlign: 'center', minWidth: 74 }}>
              <div className="tabular" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>
                {isLive || isFinished
                  ? `${match.home_score ?? 0} : ${match.away_score ?? 0}`
                  : match.match_time}
              </div>
              {match.home_penalties !== null && match.away_penalties !== null && (
                <div style={{ fontSize: 11.5, color: 'var(--ink-2)', fontWeight: 600, marginTop: 4 }}>
                  Pen: {match.home_penalties} : {match.away_penalties}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
              <TeamBadge team={match.away_team} placeholder={match.away_placeholder} size={48} />
              <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.2 }}>
                {getMatchTeamLabel(match, 'away')}
              </div>
            </div>
          </div>
        </div>

        {/* Meta info */}
        <div className="card" style={{ marginBottom: 16, boxShadow: 'none' }}>
          <div className="info-row">
            <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CalendarBlank size={15} weight="duotone" color="var(--accent)" /> Sana
            </span>
            <span className="info-val">{formatUzDate(match.match_date)}</span>
          </div>
          <div className="info-row">
            <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} weight="duotone" color="var(--accent)" /> Boshlanish vaqti
            </span>
            <span className="info-val tabular">{match.match_time}</span>
          </div>
          <div className="info-row">
            <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={15} weight="duotone" color="var(--accent)" /> Maydon
            </span>
            <span className="info-val">{match.venue || '48-maktab, Stadium'}</span>
          </div>
          {match.referee && (
            <div className="info-row">
              <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <User size={15} weight="duotone" color="var(--accent)" /> Hakam
              </span>
              <span className="info-val">{match.referee}</span>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--ink-2)' }}>
            Gollar va kartochkalar
          </div>
          {events.length === 0 ? (
            <div
              style={{
                padding: '18px 12px',
                borderRadius: 16,
                background: 'var(--surface-muted)',
                textAlign: 'center',
                fontSize: 13,
                color: 'var(--ink-3)',
              }}
            >
              Hozircha voqealar qayd etilmagan
            </div>
          ) : (
            <div className="card card-padded" style={{ paddingTop: 4, paddingBottom: 4, boxShadow: 'none' }}>
              {events.map((ev) => (
                <div className="timeline-item" key={ev.id}>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 600 }}>
                    {ev.minute ? `${ev.minute}′` : '—'}
                  </span>
                  <span style={{ display: 'grid', placeItems: 'center' }}>
                    {ev.event_type === 'yellow_card' ? (
                      <span className="event-card-dot yellow" title="Sariq kartochka" />
                    ) : ev.event_type === 'red_card' ? (
                      <span className="event-card-dot red" title="Qizil kartochka" />
                    ) : (
                      <SoccerBall size={16} weight="fill" color="var(--accent)" />
                    )}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                      {ev.player_name}
                      {ev.event_type === 'penalty' && (
                        <span style={{ fontSize: 11, color: 'var(--ink-3)', marginLeft: 5 }}>(pen)</span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>{ev.team_name}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {match.note && (
          <div className="notice-pill" style={{ marginTop: 14 }}>
            <span>{match.note}</span>
          </div>
        )}
      </div>
    </div>
  );
}
