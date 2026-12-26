import TeamBadge from './TeamBadge.jsx';
import { getMatchTeamLabel, formatShortDate } from '../lib/format.js';

export default function MatchRow({ match, onSelect, showGroup = true, showDate = false }) {
  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const homeWon =
    isFinished &&
    match.home_score !== null &&
    match.away_score !== null &&
    (match.home_score > match.away_score ||
      (match.home_score === match.away_score &&
        match.home_penalties !== null &&
        match.home_penalties > match.away_penalties));
  const awayWon =
    isFinished &&
    match.home_score !== null &&
    match.away_score !== null &&
    (match.away_score > match.home_score ||
      (match.home_score === match.away_score &&
        match.away_penalties !== null &&
        match.away_penalties > match.home_penalties));

  const subText = isLive
    ? match.live_minute
      ? `${match.live_minute}′ • LIVE`
      : 'LIVE'
    : isFinished
      ? showGroup && match.group_code
        ? `Guruh ${match.group_code} · Tugadi`
        : match.home_penalties !== null
          ? `Pen ${match.home_penalties}:${match.away_penalties}`
          : 'Tugadi'
      : showDate
        ? `${formatShortDate(match.match_date)} · ${match.group_code ? `Guruh ${match.group_code}` : match.round_name}`
        : match.group_code
          ? `Guruh ${match.group_code} · ${match.round_name}`
          : match.round_name;

  return (
    <button type="button" className="match-row" onClick={() => onSelect?.(match)}>
      <div className="match-side home">
        <span
          className={`match-team-name${!match.home_team ? ' placeholder' : ''}${awayWon ? ' loser' : ''}`}
        >
          {getMatchTeamLabel(match, 'home')}
        </span>
        <TeamBadge team={match.home_team} placeholder={match.home_placeholder} size={26} />
      </div>

      <div className="match-mid">
        <div
          className={`score-pill tabular${isLive ? ' live' : ''}${!isLive && !isFinished ? ' scheduled' : ''}`}
        >
          {isLive || isFinished
            ? `${match.home_score ?? 0} : ${match.away_score ?? 0}`
            : match.match_time}
        </div>
        <div className={`match-mid-sub${isLive ? ' live' : ''}`}>{subText}</div>
      </div>

      <div className="match-side away">
        <TeamBadge team={match.away_team} placeholder={match.away_placeholder} size={26} />
        <span
          className={`match-team-name${!match.away_team ? ' placeholder' : ''}${homeWon ? ' loser' : ''}`}
        >
          {getMatchTeamLabel(match, 'away')}
        </span>
      </div>
    </button>
  );
}
