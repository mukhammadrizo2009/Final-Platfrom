export default function TeamBadge({ team, placeholder = '?', size = 30, onDark = false }) {
  const short = team?.short_name || (placeholder ? placeholder.slice(0, 2).toUpperCase() : '?');
  const bg = team?.accent_color || (onDark ? 'rgba(255,255,255,0.16)' : '#7a8780');
  const fontSize = Math.max(9, Math.round(size * 0.31));

  return (
    <span
      className={`team-badge${onDark ? ' on-dark' : ''}`}
      style={{
        width: size,
        height: size,
        fontSize,
        backgroundColor: bg,
      }}
      aria-hidden="true"
    >
      {short.slice(0, 3)}
    </span>
  );
}
