import { db } from './db.js';

export async function getSettingsMap() {
  const { rows } = await db.query('SELECT key, value FROM settings');
  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

export async function getEnrichedData() {
  const [groupsRes, teamsRes, matchesRes, eventsRes] = await Promise.all([
    db.query('SELECT id, code, name, sort_order FROM groups ORDER BY sort_order ASC, id ASC'),
    db.query(
      'SELECT id, group_id, name, short_name, accent_color, captain, note, sort_order FROM teams ORDER BY sort_order ASC, id ASC'
    ),
    db.query(`
      SELECT id, stage, round_name, bracket_slot, group_id,
             home_team_id, away_team_id, home_placeholder, away_placeholder,
             home_score, away_score, home_penalties, away_penalties,
             status, live_minute, match_date, match_time, venue, referee, note, sort_order, updated_at
      FROM matches
      ORDER BY match_date ASC, match_time ASC, sort_order ASC, id ASC
    `),
    db.query(`
      SELECT id, match_id, team_id, player_name, event_type, minute, created_at
      FROM match_events
      ORDER BY COALESCE(minute, 999) ASC, id ASC
    `),
  ]);

  const groups = groupsRes.rows;
  const teams = teamsRes.rows;
  const matches = matchesRes.rows;
  const events = eventsRes.rows;

  const groupMap = new Map(groups.map((g) => [Number(g.id), g]));
  const teamMap = new Map(teams.map((t) => [Number(t.id), t]));
  const eventsByMatch = new Map();

  for (const ev of events) {
    const mid = Number(ev.match_id);
    if (!eventsByMatch.has(mid)) eventsByMatch.set(mid, []);
    const team = teamMap.get(Number(ev.team_id));
    eventsByMatch.get(mid).push({
      ...ev,
      id: Number(ev.id),
      match_id: mid,
      team_id: Number(ev.team_id),
      team_name: team ? team.name : '',
      team_short: team ? team.short_name : '',
    });
  }

  const enrichedMatches = matches.map((m) => {
    const id = Number(m.id);
    const homeTeam = m.home_team_id ? teamMap.get(Number(m.home_team_id)) : null;
    const awayTeam = m.away_team_id ? teamMap.get(Number(m.away_team_id)) : null;
    const group = m.group_id ? groupMap.get(Number(m.group_id)) : null;
    return {
      ...m,
      id,
      group_id: m.group_id ? Number(m.group_id) : null,
      group_code: group ? group.code : null,
      group_name: group ? group.name : null,
      home_team_id: m.home_team_id ? Number(m.home_team_id) : null,
      away_team_id: m.away_team_id ? Number(m.away_team_id) : null,
      home_team: homeTeam
        ? {
            id: Number(homeTeam.id),
            name: homeTeam.name,
            short_name: homeTeam.short_name,
            accent_color: homeTeam.accent_color,
          }
        : null,
      away_team: awayTeam
        ? {
            id: Number(awayTeam.id),
            name: awayTeam.name,
            short_name: awayTeam.short_name,
            accent_color: awayTeam.accent_color,
          }
        : null,
      home_score: m.home_score === null || m.home_score === undefined ? null : Number(m.home_score),
      away_score: m.away_score === null || m.away_score === undefined ? null : Number(m.away_score),
      home_penalties:
        m.home_penalties === null || m.home_penalties === undefined ? null : Number(m.home_penalties),
      away_penalties:
        m.away_penalties === null || m.away_penalties === undefined ? null : Number(m.away_penalties),
      events: eventsByMatch.get(id) || [],
    };
  });

  // Compute group standings & overall team stats
  const groupStatsMap = new Map();
  const overallTeamStats = new Map();

  for (const t of teams) {
    const tid = Number(t.id);
    const g = groupMap.get(Number(t.group_id));
    const baseRow = {
      team_id: tid,
      group_id: Number(t.group_id),
      group_code: g ? g.code : '',
      group_name: g ? g.name : '',
      name: t.name,
      short_name: t.short_name,
      accent_color: t.accent_color,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      form: [],
    };
    groupStatsMap.set(tid, { ...baseRow });
    overallTeamStats.set(tid, { ...baseRow });
  }

  // Head-to-head helper map for group tie-breaking
  const h2hPoints = new Map();
  const addH2h = (a, b, pts) => {
    const key = `${a}:${b}`;
    h2hPoints.set(key, (h2hPoints.get(key) || 0) + pts);
  };

  for (const m of enrichedMatches) {
    if (m.status !== 'finished' && m.status !== 'live') continue;
    if (m.home_team_id == null || m.away_team_id == null) continue;
    if (m.home_score == null || m.away_score == null) continue;

    // For standings, include only finished group matches in group table;
    // for overall team goal stats, include all finished + live matches!
    const homeOverall = overallTeamStats.get(m.home_team_id);
    const awayOverall = overallTeamStats.get(m.away_team_id);
    if (homeOverall && awayOverall && m.status === 'finished') {
      homeOverall.played += 1;
      awayOverall.played += 1;
      homeOverall.gf += m.home_score;
      homeOverall.ga += m.away_score;
      awayOverall.gf += m.away_score;
      awayOverall.ga += m.home_score;
      if (m.home_score > m.away_score) {
        homeOverall.won += 1;
        homeOverall.points += 3;
        awayOverall.lost += 1;
      } else if (m.home_score < m.away_score) {
        awayOverall.won += 1;
        awayOverall.points += 3;
        homeOverall.lost += 1;
      } else {
        homeOverall.drawn += 1;
        awayOverall.drawn += 1;
        homeOverall.points += 1;
        awayOverall.points += 1;
      }
    }

    if (m.stage === 'group' && m.status === 'finished') {
      const home = groupStatsMap.get(m.home_team_id);
      const away = groupStatsMap.get(m.away_team_id);
      if (!home || !away) continue;

      home.played += 1;
      away.played += 1;
      home.gf += m.home_score;
      home.ga += m.away_score;
      away.gf += m.away_score;
      away.ga += m.home_score;

      if (m.home_score > m.away_score) {
        home.won += 1;
        home.points += 3;
        home.form.push('W');
        away.lost += 1;
        away.form.push('L');
        addH2h(m.home_team_id, m.away_team_id, 3);
      } else if (m.home_score < m.away_score) {
        away.won += 1;
        away.points += 3;
        away.form.push('W');
        home.lost += 1;
        home.form.push('L');
        addH2h(m.away_team_id, m.home_team_id, 3);
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.points += 1;
        away.points += 1;
        home.form.push('D');
        away.form.push('D');
        addH2h(m.home_team_id, m.away_team_id, 1);
        addH2h(m.away_team_id, m.home_team_id, 1);
      }
    }
  }

  for (const row of groupStatsMap.values()) {
    row.gd = row.gf - row.ga;
    row.form = row.form.slice(-5);
  }
  for (const row of overallTeamStats.values()) {
    row.gd = row.gf - row.ga;
  }

  const standings = groups.map((g) => {
    const gid = Number(g.id);
    const rows = teams
      .filter((t) => Number(t.group_id) === gid)
      .map((t) => groupStatsMap.get(Number(t.id)))
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.gd !== a.gd) return b.gd - a.gd;
        if (b.gf !== a.gf) return b.gf - a.gf;
        const h2hA = h2hPoints.get(`${a.team_id}:${b.team_id}`) || 0;
        const h2hB = h2hPoints.get(`${b.team_id}:${a.team_id}`) || 0;
        if (h2hB !== h2hA) return h2hB - h2hA;
        return a.name.localeCompare(b.name);
      })
      .map((row, idx) => ({
        ...row,
        position: idx + 1,
        qualified: idx < 2,
      }));

    return {
      group_id: gid,
      code: g.code,
      name: g.name,
      teams_count: rows.length,
      rows,
    };
  });

  // Top scorers leaderboard (from goal & penalty_goal events)
  const scorerMap = new Map();
  const teamMatchesPlayed = new Map();
  for (const m of enrichedMatches) {
    if (m.status === 'finished' || m.status === 'live') {
      if (m.home_team_id) {
        teamMatchesPlayed.set(m.home_team_id, (teamMatchesPlayed.get(m.home_team_id) || 0) + 1);
      }
      if (m.away_team_id) {
        teamMatchesPlayed.set(m.away_team_id, (teamMatchesPlayed.get(m.away_team_id) || 0) + 1);
      }
    }
  }

  let totalGoals = 0;
  let totalYellowCards = 0;
  let totalRedCards = 0;

  for (const m of enrichedMatches) {
    if (m.status === 'finished' && m.home_score != null && m.away_score != null) {
      totalGoals += m.home_score + m.away_score;
    } else if (m.status === 'live' && m.home_score != null && m.away_score != null) {
      totalGoals += m.home_score + m.away_score;
    }
  }

  for (const ev of events) {
    if (ev.event_type === 'yellow_card') totalYellowCards += 1;
    if (ev.event_type === 'red_card') totalRedCards += 1;
    if (ev.event_type !== 'goal' && ev.event_type !== 'penalty') continue;

    const cleanName = (ev.player_name || '').trim();
    if (!cleanName) continue;
    const key = `${ev.team_id}:${cleanName.toLowerCase()}`;
    const team = teamMap.get(Number(ev.team_id));
    const group = team ? groupMap.get(Number(team.group_id)) : null;

    if (!scorerMap.has(key)) {
      scorerMap.set(key, {
        player_name: cleanName,
        team_id: Number(ev.team_id),
        team_name: team ? team.name : '',
        team_short: team ? team.short_name : '',
        accent_color: team ? team.accent_color : '#14533C',
        group_code: group ? group.code : '',
        goals: 0,
        penalties: 0,
        matches: teamMatchesPlayed.get(Number(ev.team_id)) || 0,
      });
    }
    const entry = scorerMap.get(key);
    entry.goals += 1;
    if (ev.event_type === 'penalty') entry.penalties += 1;
  }

  const topScorers = [...scorerMap.values()]
    .sort((a, b) => {
      if (b.goals !== a.goals) return b.goals - a.goals;
      if (a.penalties !== b.penalties) return a.penalties - b.penalties;
      return a.player_name.localeCompare(b.player_name);
    })
    .map((s, idx) => ({ ...s, rank: idx + 1 }));

  const topScoringTeams = [...overallTeamStats.values()]
    .sort((a, b) => {
      if (b.gf !== a.gf) return b.gf - a.gf;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.points !== a.points) return b.points - a.points;
      return a.name.localeCompare(b.name);
    })
    .map((t, idx) => ({ ...t, rank: idx + 1 }));

  const bestDefenseTeams = [...overallTeamStats.values()]
    .filter((t) => t.played > 0)
    .sort((a, b) => {
      const avgA = a.ga / a.played;
      const avgB = b.ga / b.played;
      if (avgA !== avgB) return avgA - avgB;
      if (a.ga !== b.ga) return a.ga - b.ga;
      return b.played - a.played;
    })
    .map((t, idx) => ({ ...t, rank: idx + 1 }));

  const finishedMatches = enrichedMatches.filter((m) => m.status === 'finished');
  const liveMatches = enrichedMatches.filter((m) => m.status === 'live');
  const upcomingMatches = enrichedMatches.filter((m) => m.status === 'scheduled');
  const playoffMatches = enrichedMatches.filter((m) => m.stage !== 'group');

  return {
    groups,
    teams,
    matches: enrichedMatches,
    standings,
    topScorers,
    topScoringTeams,
    bestDefenseTeams,
    playoffMatches,
    summary: {
      total_teams: teams.length,
      total_groups: groups.length,
      total_matches: enrichedMatches.length,
      group_matches_total: enrichedMatches.filter((m) => m.stage === 'group').length,
      group_matches_played: finishedMatches.filter((m) => m.stage === 'group').length,
      finished_matches: finishedMatches.length,
      live_matches: liveMatches.length,
      upcoming_matches: upcomingMatches.length,
      total_goals: totalGoals,
      avg_goals_per_match:
        finishedMatches.length > 0
          ? Number((totalGoals / Math.max(1, finishedMatches.length)).toFixed(2))
          : 0,
      total_yellow_cards: totalYellowCards,
      total_red_cards: totalRedCards,
    },
  };
}
