import { formatShortDate, getMatchTeamLabel } from '../lib/format.js';

function BracketMatchCard({ match, onSelect, isFinal = false }) {
  const showScore = match.status === 'finished' || match.status === 'live';
  return (
    <button
      type="button"
      className={`bracket-card${isFinal ? ' final' : ''}`}
      onClick={() => onSelect?.(match)}
    >
      <div className="bracket-meta">
        <span>{match.round_name}</span>
        <span className="tabular">
          {formatShortDate(match.match_date)} · {match.match_time}
        </span>
      </div>
      <div className={`bracket-team${!match.home_team ? ' muted' : ''}`}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {getMatchTeamLabel(match, 'home')}
        </span>
        <span className="bracket-score tabular">
          {showScore ? match.home_score ?? 0 : '—'}
        </span>
      </div>
      <div className={`bracket-team${!match.away_team ? ' muted' : ''}`}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {getMatchTeamLabel(match, 'away')}
        </span>
        <span className="bracket-score tabular">
          {showScore ? match.away_score ?? 0 : '—'}
        </span>
      </div>
    </button>
  );
}

export default function BracketView({ playoffMatches = [], onSelect }) {
  const qf = playoffMatches.filter((m) => m.stage === 'quarterfinal');
  const sf = playoffMatches.filter((m) => m.stage === 'semifinal');
  const finals = playoffMatches.filter((m) => m.stage === 'final' || m.stage === 'third_place');

  return (
    <div className="section-block">
      <div className="notice-pill">
        <span>
          Pley-off bosqichi <strong>bitta o‘yindan</strong> iborat. Har bir guruhdan faqat 1- va 2-o‘rinni olgan jamoalar qatnashadi. Durang bo‘lsa — penaltilar seriyasi.
        </span>
      </div>

      <div className="bracket-scroll">
        <div className="bracket-grid">
          <div className="bracket-col">
            <div className="bracket-col-title">Chorak final (1/4)</div>
            <div className="bracket-slots">
              {qf.map((m) => (
                <BracketMatchCard key={m.id} match={m} onSelect={onSelect} />
              ))}
            </div>
          </div>

          <div className="bracket-col">
            <div className="bracket-col-title">Yarim final (1/2)</div>
            <div className="bracket-slots">
              {sf.map((m) => (
                <BracketMatchCard key={m.id} match={m} onSelect={onSelect} />
              ))}
            </div>
          </div>

          <div className="bracket-col">
            <div className="bracket-col-title">Final & 3-o‘rin</div>
            <div className="bracket-slots">
              {finals
                .slice()
                .sort((a, b) => (a.stage === 'final' ? -1 : b.stage === 'final' ? 1 : 0))
                .map((m) => (
                  <BracketMatchCard
                    key={m.id}
                    match={m}
                    onSelect={onSelect}
                    isFinal={m.stage === 'final'}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
