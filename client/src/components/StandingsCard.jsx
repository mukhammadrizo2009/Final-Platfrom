import TeamBadge from './TeamBadge.jsx';

export default function StandingsCard({ group, compact = false }) {
  return (
    <div className="card">
      <div className="standings-head">
        <h3 className="standings-title">{group.name}</h3>
        <span className="standings-tag">Top 2 → Pley-off</span>
      </div>
      <div className="table-scroll">
        <table className="standings-table">
          <thead>
            <tr>
              <th style={{ paddingLeft: 12 }}>#</th>
              <th className="col-team">Jamoa</th>
              <th>O‘</th>
              {!compact && (
                <>
                  <th>G‘</th>
                  <th>D</th>
                  <th>M</th>
                  <th>Gol</th>
                </>
              )}
              <th>±</th>
              <th style={{ paddingRight: 12 }}>Och</th>
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row) => (
              <tr key={row.team_id} className={row.qualified ? 'qualified' : ''}>
                <td className="col-pos tabular">{row.position}</td>
                <td className="col-team">
                  <div className="table-team-cell">
                    <TeamBadge team={row} size={22} />
                    <span>{row.name}</span>
                  </div>
                </td>
                <td className="tabular">{row.played}</td>
                {!compact && (
                  <>
                    <td className="tabular">{row.won}</td>
                    <td className="tabular">{row.drawn}</td>
                    <td className="tabular">{row.lost}</td>
                    <td className="tabular">
                      {row.gf}:{row.ga}
                    </td>
                  </>
                )}
                <td className="tabular">
                  {row.gd > 0 ? `+${row.gd}` : row.gd}
                </td>
                <td className="col-pts tabular">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
