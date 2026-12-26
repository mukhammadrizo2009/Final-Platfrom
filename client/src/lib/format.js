const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
];

const UZ_DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

export function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTomorrowStr() {
  const d = new Date(Date.now() + 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatUzDate(dateStr, includeDay = true) {
  if (!dateStr) return '';
  const today = getTodayStr();
  const tomorrow = getTomorrowStr();
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const short = `${d}-${UZ_MONTHS[(m || 1) - 1]}`;

  if (dateStr === today) return `Bugun, ${short}`;
  if (dateStr === tomorrow) return `Ertaga, ${short}`;
  if (!includeDay) return short;
  return `${short}, ${UZ_DAYS[dt.getDay()]}`;
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  return `${d}.${String(m).padStart(2, '0')}`;
}

export function formatDateTimeIso(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mo} ${hh}:${mm}`;
}

export function getCountdownParts(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const target = new Date(y, m - 1, d, hh, mm, 0).getTime();
  const diff = target - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, started: false };
}

export function getMatchTeamLabel(match, side) {
  const team = side === 'home' ? match.home_team : match.away_team;
  if (team) return team.name;
  const placeholder = side === 'home' ? match.home_placeholder : match.away_placeholder;
  return placeholder || 'Aniqlanmagan';
}

export function getStageLabel(match) {
  if (match.stage === 'group') {
    return `${match.group_name || `Guruh ${match.group_code || ''}`} · ${match.round_name}`;
  }
  return match.round_name || 'Pley-off';
}

export function getPageLabel(path) {
  if (path === '/' || path === '') return 'Bosh sahifa';
  if (path.startsWith('/matches')) return 'O‘yinlar';
  if (path.startsWith('/groups')) return 'Guruhlar';
  if (path.startsWith('/stats')) return 'Statistika';
  if (path.startsWith('/info')) return 'Turnir haqida';
  return path;
}
