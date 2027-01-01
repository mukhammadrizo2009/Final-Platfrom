import { useCallback, useEffect, useState } from 'react';
import {
  SignOut,
  Plus,
  Trash,
  X,
  ArrowsClockwise,
  DeviceMobile,
  Desktop,
  DeviceTablet,
  UsersThree,
  Eye,
  ChartBar,
  ShieldCheck,
  GitBranch,
  ArrowCounterClockwise,
  SoccerBall,
  CalendarPlus,
  Check,
  FloppyDisk,
} from '@phosphor-icons/react';
import { apiFetch, setAdminToken } from '../lib/api.js';
import { formatDateTimeIso, formatShortDate, getMatchTeamLabel, getPageLabel } from '../lib/format.js';
import TeamBadge from '../components/TeamBadge.jsx';

const PALETTE_SWATCHES = ['#0B63F6', '#00A86B', '#0EA5E9', '#E53935', '#D98A00', '#0F294E', '#0D9488', '#F97316'];

function MatchEditorSheet({ match, teams, groups, onClose, onSaved, notify }) {
  const isNew = !match?.id;
  const [form, setForm] = useState({
    stage: match?.stage || 'group',
    round_name: match?.round_name || '1-tur',
    group_id: match?.group_id || groups[0]?.id || '',
    home_team_id: match?.home_team_id || '',
    away_team_id: match?.away_team_id || '',
    home_placeholder: match?.home_placeholder || '',
    away_placeholder: match?.away_placeholder || '',
    home_score: match?.home_score ?? '',
    away_score: match?.away_score ?? '',
    home_penalties: match?.home_penalties ?? '',
    away_penalties: match?.away_penalties ?? '',
    status: match?.status || 'scheduled',
    live_minute: match?.live_minute || '',
    match_date: match?.match_date || new Date().toISOString().slice(0, 10),
    match_time: match?.match_time || '16:00',
    venue: match?.venue || '48-maktab, Stadium',
    referee: match?.referee || '',
    note: match?.note || '',
  });
  const [saving, setSaving] = useState(false);

  const [evTeamId, setEvTeamId] = useState(match?.home_team_id || '');
  const [evPlayer, setEvPlayer] = useState('');
  const [evType, setEvType] = useState('goal');
  const [evMinute, setEvMinute] = useState(match?.live_minute || '');
  const [autoSync, setAutoSync] = useState(true);
  const [events, setEvents] = useState(match?.events || []);

  useEffect(() => {
    setEvents(match?.events || []);
    setEvTeamId(match?.home_team_id || '');
  }, [match]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        group_id: form.stage === 'group' ? form.group_id || null : null,
        home_team_id: form.home_team_id || null,
        away_team_id: form.away_team_id || null,
      };
      if (isNew) {
        await apiFetch('/api/admin/matches', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Yangi o‘yin qo‘shildi');
      } else {
        await apiFetch(`/api/admin/matches/${match.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('O‘yin saqlandi');
      }
      onSaved();
      onClose();
    } catch (err) {
      notify(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!match?.id || !evTeamId || !evPlayer.trim()) return;
    try {
      const res = await apiFetch(`/api/admin/matches/${match.id}/events`, {
        method: 'POST',
        body: JSON.stringify({
          team_id: Number(evTeamId),
          player_name: evPlayer.trim(),
          event_type: evType,
          minute: evMinute === '' ? null : Number(evMinute),
          auto_sync_score: autoSync,
        }),
      });
      const teamObj = teams.find((t) => Number(t.id) === Number(evTeamId));
      setEvents((prev) => [
        ...prev,
        {
          id: res.id,
          team_id: Number(evTeamId),
          team_name: teamObj?.name || '',
          player_name: evPlayer.trim(),
          event_type: evType,
          minute: evMinute === '' ? null : Number(evMinute),
        },
      ]);
      if (autoSync && (evType === 'goal' || evType === 'penalty')) {
        if (Number(evTeamId) === Number(form.home_team_id)) {
          setForm((f) => ({ ...f, home_score: Number(f.home_score || 0) + 1 }));
        } else if (Number(evTeamId) === Number(form.away_team_id)) {
          setForm((f) => ({ ...f, away_score: Number(f.away_score || 0) + 1 }));
        }
      }
      setEvPlayer('');
      notify('Hodisa qo‘shildi');
      onSaved();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteEvent = async (ev) => {
    try {
      await apiFetch(`/api/admin/events/${ev.id}?syncScore=true`, { method: 'DELETE' });
      setEvents((prev) => prev.filter((item) => item.id !== ev.id));
      if (ev.event_type === 'goal' || ev.event_type === 'penalty') {
        if (Number(ev.team_id) === Number(form.home_team_id) && Number(form.home_score || 0) > 0) {
          setForm((f) => ({ ...f, home_score: Number(f.home_score) - 1 }));
        } else if (Number(ev.team_id) === Number(form.away_team_id) && Number(form.away_score || 0) > 0) {
          setForm((f) => ({ ...f, away_score: Number(f.away_score) - 1 }));
        }
      }
      notify('Hodisa o‘chirildi');
      onSaved();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteMatch = async () => {
    if (!match?.id || !window.confirm('Ushbu o‘yinni o‘chirmoqchimisiz?')) return;
    try {
      await apiFetch(`/api/admin/matches/${match.id}`, { method: 'DELETE' });
      notify('O‘yin o‘chirildi');
      onSaved();
      onClose();
    } catch (err) {
      notify(err.message);
    }
  };

  const matchTeams = [
    teams.find((t) => Number(t.id) === Number(form.home_team_id)),
    teams.find((t) => Number(t.id) === Number(form.away_team_id)),
  ].filter(Boolean);

  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h3 className="sheet-title">{isNew ? 'Yangi o‘yin qo‘shish' : 'O‘yinni boshqarish'}</h3>
          <button type="button" className="icon-pill-btn" onClick={onClose}>
            <X size={20} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="segmented">
            {[
              { id: 'scheduled', label: 'Rejada' },
              { id: 'live', label: 'LIVE' },
              { id: 'finished', label: 'Tugagan' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                className={`seg-btn${form.status === st.id ? ' active' : ''}`}
                onClick={() => setForm((f) => ({ ...f, status: st.id }))}
              >
                {st.id === 'live' ? `● ${st.label}` : st.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label className="field-label">Bosqich</label>
              <select className="select" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                <option value="group">Guruh bosqichi</option>
                <option value="quarterfinal">Chorak final</option>
                <option value="semifinal">Yarim final</option>
                <option value="third_place">3-o‘rin uchun</option>
                <option value="final">Final</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Tur / Nomi</label>
              <input className="input" value={form.round_name} onChange={(e) => setForm({ ...form, round_name: e.target.value })} />
            </div>
          </div>

          {form.stage === 'group' && (
            <div className="field">
              <label className="field-label">Guruh</label>
              <select className="select" value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value })}>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label className="field-label">Mezbon jamoa</label>
              <select className="select" value={form.home_team_id} onChange={(e) => setForm({ ...form, home_team_id: e.target.value })}>
                <option value="">— Tanlanmagan —</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Mehmon jamoa</label>
              <select className="select" value={form.away_team_id} onChange={(e) => setForm({ ...form, away_team_id: e.target.value })}>
                <option value="">— Tanlanmagan —</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div className="field">
              <label className="field-label">Mezbon gol</label>
              <input type="number" min="0" className="input tabular" value={form.home_score} onChange={(e) => setForm({ ...form, home_score: e.target.value })} placeholder="0" />
            </div>
            <div className="field">
              <label className="field-label">Mehmon gol</label>
              <input type="number" min="0" className="input tabular" value={form.away_score} onChange={(e) => setForm({ ...form, away_score: e.target.value })} placeholder="0" />
            </div>
            <div className="field">
              <label className="field-label">Daqiqa (30 gacha)</label>
              <input className="input tabular" value={form.live_minute} onChange={(e) => setForm({ ...form, live_minute: e.target.value })} placeholder="mas: 18" />
            </div>
          </div>

          {form.stage !== 'group' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field">
                <label className="field-label">Penalti (mezbon)</label>
                <input type="number" min="0" className="input tabular" value={form.home_penalties} onChange={(e) => setForm({ ...form, home_penalties: e.target.value })} />
              </div>
              <div className="field">
                <label className="field-label">Penalti (mehmon)</label>
                <input type="number" min="0" className="input tabular" value={form.away_penalties} onChange={(e) => setForm({ ...form, away_penalties: e.target.value })} />
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label className="field-label">Sana</label>
              <input type="date" className="input" value={form.match_date} onChange={(e) => setForm({ ...form, match_date: e.target.value })} required />
            </div>
            <div className="field">
              <label className="field-label">Vaqt</label>
              <input type="time" className="input" value={form.match_time} onChange={(e) => setForm({ ...form, match_time: e.target.value })} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label className="field-label">Maydon</label>
              <input className="input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            </div>
            <div className="field">
              <label className="field-label">Hakam</label>
              <input className="input" value={form.referee} onChange={(e) => setForm({ ...form, referee: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Izoh</label>
            <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ixtiyoriy eslatma" />
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
              <Check size={16} weight="bold" />
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
            {!isNew && (
              <button type="button" className="btn btn-danger" onClick={handleDeleteMatch}>
                <Trash size={16} weight="duotone" />
              </button>
            )}
          </div>
        </form>

        {!isNew && matchTeams.length > 0 && (
          <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--divider)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Gollar va kartochkalar kiritish</div>
            <form onSubmit={handleAddEvent} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <select className="select" value={evTeamId} onChange={(e) => setEvTeamId(e.target.value)}>
                  {matchTeams.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <select className="select" value={evType} onChange={(e) => setEvType(e.target.value)}>
                  <option value="goal">Gol</option>
                  <option value="penalty">Penalti (gol)</option>
                  <option value="yellow_card">Sariq kartochka</option>
                  <option value="red_card">Qizil kartochka</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 76px auto', gap: 8 }}>
                <input className="input" placeholder="Futbolchi ismi" value={evPlayer} onChange={(e) => setEvPlayer(e.target.value)} />
                <input className="input tabular" type="number" min="1" max="60" placeholder="Daq" value={evMinute} onChange={(e) => setEvMinute(e.target.value)} />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={16} weight="bold" />
                </button>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                <input type="checkbox" checked={autoSync} onChange={(e) => setAutoSync(e.target.checked)} />
                Gol kiritilganda hisobni avtomatik oshirish
              </label>
            </form>

            {events.length > 0 && (
              <div className="card" style={{ marginTop: 12, boxShadow: 'none' }}>
                {events.map((ev) => (
                  <div key={ev.id} className="info-row" style={{ padding: '9px 12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--ink-3)', width: 28 }}>
                        {ev.minute ? `${ev.minute}′` : '—'}
                      </span>
                      {ev.event_type === 'yellow_card' ? (
                        <span className="event-card-dot yellow" />
                      ) : ev.event_type === 'red_card' ? (
                        <span className="event-card-dot red" />
                      ) : (
                        <SoccerBall size={15} weight="fill" color="var(--accent)" />
                      )}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{ev.player_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>{ev.team_name}</div>
                      </div>
                    </div>
                    <button type="button" className="icon-pill-btn" onClick={() => handleDeleteEvent(ev)} title="O‘chirish">
                      <Trash size={15} color="var(--live)" weight="duotone" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminPage({ onPublicChange, notify }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [dashboard, setDashboard] = useState(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [tab, setTab] = useState('analytics');
  const [matchFilter, setMatchFilter] = useState('all');
  const [editingMatch, setEditingMatch] = useState(null);
  const [settingsForm, setSettingsForm] = useState({});

  // Full production Groups & Teams manager state
  const [groupDrafts, setGroupDrafts] = useState({});
  const [teamDrafts, setTeamDrafts] = useState({});
  const [newGroup, setNewGroup] = useState({ code: '', name: '' });
  const [newTeamByGroup, setNewTeamByGroup] = useState({});

  const loadDashboard = useCallback(async () => {
    setLoadingDash(true);
    try {
      const res = await apiFetch('/api/admin/dashboard');
      setDashboard(res);
      setSettingsForm(res.settings || {});
    } catch (err) {
      if (err.status === 401) {
        setAdmin(null);
        setAdminToken('');
      } else {
        notify(err.message);
      }
    } finally {
      setLoadingDash(false);
    }
  }, [notify]);

  useEffect(() => {
    apiFetch('/api/admin/me')
      .then((res) => {
        setAdmin(res.admin);
        loadDashboard();
      })
      .catch(() => setAdmin(null))
      .finally(() => setAuthChecked(true));
  }, [loadDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await apiFetch('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAdminToken(res.token);
      setAdmin(res.admin);
      loadDashboard();
      notify('Admin panelga xush kelibsiz');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setAdminToken('');
    setAdmin(null);
    setDashboard(null);
  };

  // Group CRUD handlers
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroup.name.trim() || !newGroup.code.trim()) return;
    try {
      await apiFetch('/api/admin/groups', {
        method: 'POST',
        body: JSON.stringify(newGroup),
      });
      setNewGroup({ code: '', name: '' });
      notify('Yangi guruh yaratildi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveGroup = async (g) => {
    const draft = groupDrafts[g.id] || {};
    try {
      await apiFetch(`/api/admin/groups/${g.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: draft.name ?? g.name,
          code: draft.code ?? g.code,
        }),
      });
      notify('Guruh yangilandi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteGroup = async (g) => {
    if (!window.confirm(`${g.name} va undagi barcha jamoalarni o‘chirmoqchimisiz?`)) return;
    try {
      await apiFetch(`/api/admin/groups/${g.id}`, { method: 'DELETE' });
      notify('Guruh o‘chirildi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleGenerateFixtures = async (g) => {
    try {
      const res = await apiFetch(`/api/admin/groups/${g.id}/generate-fixtures`, {
        method: 'POST',
        body: JSON.stringify({ start_date: new Date().toISOString().slice(0, 10) }),
      });
      notify(`${g.name}: ${res.created} ta yangi o‘yin yaratildi`);
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  // Team CRUD handlers
  const handleAddTeam = async (groupId) => {
    const draft = newTeamByGroup[groupId] || {};
    if (!String(draft.name || '').trim()) return;
    try {
      await apiFetch('/api/admin/teams', {
        method: 'POST',
        body: JSON.stringify({
          group_id: groupId,
          name: draft.name.trim(),
          short_name: (draft.short_name || '').trim(),
          accent_color: draft.accent_color || PALETTE_SWATCHES[groupId % PALETTE_SWATCHES.length],
        }),
      });
      setNewTeamByGroup((prev) => ({ ...prev, [groupId]: { name: '', short_name: '' } }));
      notify('Jamoa qo‘shildi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveTeam = async (team) => {
    const draft = teamDrafts[team.id] || {};
    try {
      await apiFetch(`/api/admin/teams/${team.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          group_id: draft.group_id ?? team.group_id,
          name: draft.name ?? team.name,
          short_name: draft.short_name ?? team.short_name,
          captain: draft.captain ?? team.captain,
          accent_color: draft.accent_color ?? team.accent_color,
        }),
      });
      notify(`${draft.name ?? team.name} saqlandi`);
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteTeam = async (team) => {
    if (!window.confirm(`${team.name} jamoasini o‘chirmoqchimisiz?`)) return;
    try {
      await apiFetch(`/api/admin/teams/${team.id}`, { method: 'DELETE' });
      notify('Jamoa o‘chirildi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      notify('Turnir sozlamalari saqlandi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSyncPlayoff = async () => {
    try {
      await apiFetch('/api/admin/playoff/sync', { method: 'POST' });
      notify('Pley-off setkasi yangilandi');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleResetScores = async () => {
    if (!window.confirm('Barcha o‘yin hisoblari, gollar va pley-off juftliklari tozalanadi. Guruhlar va jamoalar saqlanadi. Davom etasizmi?')) return;
    try {
      await apiFetch('/api/admin/reset-scores', { method: 'POST' });
      notify('Demo natijalar tozalandi — turnir boshlashga tayyor!');
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteAllMatches = async () => {
    if (!window.confirm('DIQQAT: Barcha o‘yinlar va gollar butunlay o‘chiriladi (guruhlar va jamoalar saqlanadi). Qayta o‘zingiz kiritmoqchimisiz?')) return;
    try {
      const res = await apiFetch('/api/admin/matches', { method: 'DELETE' });
      notify(`${res.deleted ?? 0} ta o‘yin o‘chirildi — endi yangidan kiritishingiz mumkin`);
      loadDashboard();
      onPublicChange?.();
    } catch (err) {
      notify(err.message);
    }
  };

  if (!authChecked) {
    return (
      <div className="page-stack">
        <div className="skeleton" style={{ height: 280 }} />
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="page-stack" style={{ maxWidth: 400, margin: '28px auto' }}>
        <div className="card card-padded" style={{ padding: 26 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', marginBottom: 22 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                background: 'linear-gradient(135deg, #072047 0%, #0b63f6 100%)',
                color: '#ffffff',
                display: 'grid',
                placeItems: 'center',
                marginBottom: 14,
                boxShadow: 'var(--accent-glow)',
              }}
            >
              <ShieldCheck size={28} weight="fill" />
            </div>
            <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800, letterSpacing: '-0.025em' }}>
              Admin panel
            </h1>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--ink-3)' }}>
              Guruhlar, o‘yinlar va tashriflar boshqaruvi
            </p>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label className="field-label">Email</label>
              <input type="email" className="input" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div className="field">
              <label className="field-label">Parol</label>
              <input type="password" className="input" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </div>
            {loginError && (
              <div style={{ fontSize: 12.5, color: 'var(--live)', fontWeight: 600 }}>{loginError}</div>
            )}
            <button type="submit" className="btn btn-primary btn-block" disabled={loggingIn} style={{ marginTop: 4 }}>
              {loggingIn ? 'Tekshirilmoqda...' : 'Kirish'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const a = dashboard?.analytics || {};
  const matches = dashboard?.matches || [];
  const teams = dashboard?.teams || [];
  const groups = dashboard?.groups || [];
  const maxDaily = Math.max(1, ...(a.dailySeries || []).map((d) => d.views));
  const totalDevices = (a.byDevice?.mobile || 0) + (a.byDevice?.desktop || 0) + (a.byDevice?.tablet || 0) || 1;

  const filteredMatches = matches.filter((m) => {
    if (matchFilter === 'live') return m.status === 'live';
    if (matchFilter === 'scheduled') return m.status === 'scheduled';
    if (matchFilter === 'finished') return m.status === 'finished';
    if (matchFilter === 'playoff') return m.stage !== 'group';
    return true;
  });

  return (
    <div className="page-stack">
      <div className="section-head">
        <div>
          <h1 className="section-title" style={{ fontSize: 21 }}>Admin boshqaruv</h1>
          <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>
            {admin.email} · DB: <strong>{dashboard?.dbDialect || '...'}</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard} disabled={loadingDash} title="Yangilash">
            <ArrowsClockwise size={15} weight="bold" />
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
            <SignOut size={15} weight="bold" /> Chiqish
          </button>
        </div>
      </div>

      <div className="segmented" role="tablist">
        <button type="button" className={`seg-btn${tab === 'analytics' ? ' active' : ''}`} onClick={() => setTab('analytics')}>Tashriflar</button>
        <button type="button" className={`seg-btn${tab === 'matches' ? ' active' : ''}`} onClick={() => setTab('matches')}>O‘yinlar</button>
        <button type="button" className={`seg-btn${tab === 'teams' ? ' active' : ''}`} onClick={() => setTab('teams')}>Guruhlar</button>
        <button type="button" className={`seg-btn${tab === 'settings' ? ' active' : ''}`} onClick={() => setTab('settings')}>Sozlama</button>
      </div>

      {/* ANALYTICS */}
      {tab === 'analytics' && (
        <div className="page-stack">
          <div className="kpi-strip">
            <div className="kpi-tile">
              <div className="kpi-val tabular">{a.totalVisits ?? 0}</div>
              <div className="kpi-lbl">Jami kirish</div>
            </div>
            <div className="kpi-tile">
              <div className="kpi-val tabular" style={{ color: 'var(--accent)' }}>{a.uniqueVisitors ?? 0}</div>
              <div className="kpi-lbl">Foydalanuvchi</div>
            </div>
            <div className="kpi-tile">
              <div className="kpi-val tabular">{a.todayVisits ?? 0}</div>
              <div className="kpi-lbl">Bugungi</div>
            </div>
            <div className="kpi-tile">
              <div className="kpi-val tabular" style={{ color: 'var(--live)' }}>{a.activeNow ?? 0}</div>
              <div className="kpi-lbl">Oxirgi 15d</div>
            </div>
          </div>

          <div className="card card-padded">
            <div className="section-head" style={{ padding: 0, marginBottom: 4 }}>
              <h2 className="section-title">So‘nggi 7 kunlik faollik</h2>
              <span className="section-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ChartBar size={14} weight="duotone" /> Ko‘rishlar
              </span>
            </div>
            <div className="mini-bars">
              {(a.dailySeries || []).map((day) => (
                <div className="mini-bar-col" key={day.date}>
                  <span className="mini-bar-val tabular">{day.views}</span>
                  <div className="mini-bar-track">
                    <div
                      className="mini-bar-fill"
                      style={{ height: `${Math.max(day.views > 0 ? 10 : 0, Math.round((day.views / maxDaily) * 100))}%` }}
                    />
                  </div>
                  <span className="mini-bar-lbl tabular">{formatShortDate(day.date)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 className="section-title">Qurilmalar</h2>
              {[
                { key: 'mobile', label: 'Telefon', icon: DeviceMobile },
                { key: 'desktop', label: 'Kompyuter', icon: Desktop },
                { key: 'tablet', label: 'Planshet', icon: DeviceTablet },
              ].map(({ key, label, icon: Icon }) => {
                const count = a.byDevice?.[key] || 0;
                const pct = Math.round((count / totalDevices) * 100);
                return (
                  <div className="progress-row" key={key}>
                    <div className="progress-meta">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Icon size={15} weight="duotone" color="var(--accent)" /> {label}
                      </span>
                      <span className="tabular">{count} ({pct}%)</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="section-title">Eng ko‘p ko‘rilgan sahifalar</h2>
              {(a.topPages || []).length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>Hali tashriflar yo‘q</div>
              ) : (
                (a.topPages || []).map((p) => (
                  <div key={p.path} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ fontWeight: 500, color: 'var(--ink-2)' }}>{getPageLabel(p.path)}</span>
                    <span className="tabular" style={{ fontWeight: 700, color: 'var(--accent)' }}>{p.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <section className="section-block">
            <div className="section-head">
              <h2 className="section-title">Oxirgi tashriflar jurnali</h2>
              <span className="section-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Eye size={14} weight="duotone" /> So‘nggi {(a.recentVisits || []).length}
              </span>
            </div>
            <div className="card">
              {(a.recentVisits || []).length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--ink-3)' }}>
                  Saytga kiruvchilar paydo bo‘lganda shu yerda ko‘rinadi
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="standings-table">
                    <thead>
                      <tr>
                        <th className="col-team">Vaqt</th>
                        <th style={{ textAlign: 'left' }}>Sahifa</th>
                        <th>Qurilma</th>
                        <th>Brauzer / OS</th>
                        <th style={{ paddingRight: 12 }}>ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(a.recentVisits || []).map((v) => (
                        <tr key={v.id}>
                          <td className="col-team tabular" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                            {formatDateTimeIso(v.created_at)}
                          </td>
                          <td style={{ textAlign: 'left', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>
                            {getPageLabel(v.path)}
                          </td>
                          <td style={{ fontSize: 12 }}>{v.device === 'mobile' ? 'Telefon' : v.device === 'tablet' ? 'Planshet' : 'Kompyuter'}</td>
                          <td style={{ fontSize: 12 }}>{v.browser} · {v.os}</td>
                          <td className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', paddingRight: 12 }}>
                            {String(v.visitor_id || '').slice(-6)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* MATCHES */}
      {tab === 'matches' && (
        <div className="page-stack">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingMatch({})}>
              <Plus size={15} weight="bold" /> Yangi o‘yin
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSyncPlayoff}>
              <GitBranch size={15} weight="duotone" /> Pley-offni yangilash
            </button>
            {matches.length > 0 && (
              <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteAllMatches}>
                <Trash size={15} weight="duotone" /> Barchasini o‘chirish
              </button>
            )}
          </div>

          <div className="chip-row">
            {[
              { id: 'all', label: `Hammasi (${matches.length})` },
              { id: 'live', label: 'Jonli' },
              { id: 'scheduled', label: 'Rejadagi' },
              { id: 'finished', label: 'Tugagan' },
              { id: 'playoff', label: 'Pley-off' },
            ].map((c) => (
              <button key={c.id} type="button" className={`filter-chip${matchFilter === c.id ? ' active' : ''}`} onClick={() => setMatchFilter(c.id)}>
                {c.label}
              </button>
            ))}
          </div>

          <div className="card">
            {filteredMatches.map((m) => (
              <button key={m.id} type="button" className="match-row" onClick={() => setEditingMatch(m)}>
                <div className="match-side home">
                  <span className="match-team-name">{getMatchTeamLabel(m, 'home')}</span>
                  <TeamBadge team={m.home_team} placeholder={m.home_placeholder} size={24} />
                </div>
                <div className="match-mid">
                  <div className={`score-pill tabular${m.status === 'live' ? ' live' : m.status === 'scheduled' ? ' scheduled' : ''}`}>
                    {m.status === 'scheduled' ? m.match_time : `${m.home_score ?? 0} : ${m.away_score ?? 0}`}
                  </div>
                  <div className={`match-mid-sub${m.status === 'live' ? ' live' : ''}`}>
                    {m.status === 'live' ? `${m.live_minute || ''}′ LIVE` : `${formatShortDate(m.match_date)} · ${m.group_code ? `G${m.group_code}` : m.round_name}`}
                  </div>
                </div>
                <div className="match-side away">
                  <TeamBadge team={m.away_team} placeholder={m.away_placeholder} size={24} />
                  <span className="match-team-name">{getMatchTeamLabel(m, 'away')}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* FULL PRODUCTION GROUPS & TEAMS MANAGER */}
      {tab === 'teams' && (
        <div className="page-stack">
          {/* Create new group */}
          <form onSubmit={handleCreateGroup} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Yangi guruh yaratish</div>
            <div style={{ display: 'grid', gridTemplateColumns: '76px 1fr auto', gap: 8 }}>
              <input
                className="input"
                placeholder="Kod (E)"
                maxLength={4}
                value={newGroup.code}
                onChange={(e) => setNewGroup({ ...newGroup, code: e.target.value.toUpperCase() })}
                required
              />
              <input
                className="input"
                placeholder="Guruh nomi (mas: Гурӯҳи Е)"
                value={newGroup.name}
                onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={16} weight="bold" /> Qo‘shish
              </button>
            </div>
          </form>

          {groups.map((g) => {
            const gDraft = groupDrafts[g.id] || {};
            const gTeams = teams.filter((t) => Number(t.group_id) === Number(g.id));
            const newT = newTeamByGroup[g.id] || {};

            return (
              <div className="card" key={g.id}>
                {/* Editable group header */}
                <div style={{ padding: 12, borderBottom: '1px solid var(--divider)', display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--surface-hover)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto auto', gap: 6, alignItems: 'center' }}>
                    <input
                      className="input"
                      style={{ padding: '7px 8px', fontSize: 12.5, textAlign: 'center', fontWeight: 700 }}
                      maxLength={4}
                      value={gDraft.code ?? g.code}
                      onChange={(e) =>
                        setGroupDrafts((prev) => ({
                          ...prev,
                          [g.id]: { ...prev[g.id], code: e.target.value.toUpperCase() },
                        }))
                      }
                    />
                    <input
                      className="input"
                      style={{ padding: '7px 10px', fontSize: 13.5, fontWeight: 700 }}
                      value={gDraft.name ?? g.name}
                      onChange={(e) =>
                        setGroupDrafts((prev) => ({
                          ...prev,
                          [g.id]: { ...prev[g.id], name: e.target.value },
                        }))
                      }
                    />
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSaveGroup(g)} title="Guruhni saqlash">
                      <FloppyDisk size={15} weight="duotone" />
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteGroup(g)} title="Guruhni o‘chirish">
                      <Trash size={15} weight="duotone" />
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="badge-soft accent">
                      <UsersThree size={12} weight="duotone" /> {gTeams.length} jamoa
                    </span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleGenerateFixtures(g)}>
                      <CalendarPlus size={14} weight="duotone" /> Taqvim tuzish
                    </button>
                  </div>
                </div>

                {/* Teams list inside group */}
                {gTeams.map((t) => {
                  const d = teamDrafts[t.id] || {};
                  return (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        padding: '10px 12px',
                        borderBottom: '1px solid var(--divider)',
                      }}
                    >
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 64px auto auto', gap: 6, alignItems: 'center' }}>
                        <input
                          className="input"
                          style={{ padding: '7px 10px', fontSize: 13 }}
                          value={d.name ?? t.name}
                          onChange={(e) =>
                            setTeamDrafts((prev) => ({ ...prev, [t.id]: { ...prev[t.id], name: e.target.value } }))
                          }
                        />
                        <input
                          className="input"
                          style={{ padding: '7px 6px', fontSize: 12, textAlign: 'center' }}
                          maxLength={4}
                          value={d.short_name ?? t.short_name}
                          onChange={(e) =>
                            setTeamDrafts((prev) => ({ ...prev, [t.id]: { ...prev[t.id], short_name: e.target.value } }))
                          }
                        />
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSaveTeam(t)} title="Saqlash">
                          <Check size={15} weight="bold" />
                        </button>
                        <button type="button" className="icon-pill-btn" onClick={() => handleDeleteTeam(t)} title="O‘chirish">
                          <Trash size={15} color="var(--live)" weight="duotone" />
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '4px 8px', fontSize: 11.5 }}
                          value={d.group_id ?? t.group_id}
                          onChange={(e) =>
                            setTeamDrafts((prev) => ({ ...prev, [t.id]: { ...prev[t.id], group_id: Number(e.target.value) } }))
                          }
                        >
                          {groups.map((opt) => (
                            <option key={opt.id} value={opt.id}>{opt.name}</option>
                          ))}
                        </select>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {PALETTE_SWATCHES.slice(0, 6).map((hex) => {
                            const active = (d.accent_color ?? t.accent_color) === hex;
                            return (
                              <button
                                key={hex}
                                type="button"
                                onClick={() =>
                                  setTeamDrafts((prev) => ({ ...prev, [t.id]: { ...prev[t.id], accent_color: hex } }))
                                }
                                style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: '50%',
                                  background: hex,
                                  border: active ? '2px solid var(--ink)' : '1px solid rgba(0,0,0,0.1)',
                                  cursor: 'pointer',
                                  padding: 0,
                                }}
                                aria-label={hex}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Add team into this group */}
                <div style={{ padding: 10, display: 'grid', gridTemplateColumns: '1fr 68px auto', gap: 6, background: 'var(--surface-muted)' }}>
                  <input
                    className="input"
                    style={{ background: 'var(--surface)', padding: '7px 10px', fontSize: 13 }}
                    placeholder="+ Yangi jamoa nomi..."
                    value={newT.name || ''}
                    onChange={(e) =>
                      setNewTeamByGroup((prev) => ({
                        ...prev,
                        [g.id]: { ...prev[g.id], name: e.target.value },
                      }))
                    }
                  />
                  <input
                    className="input"
                    style={{ background: 'var(--surface)', padding: '7px 6px', fontSize: 12, textAlign: 'center' }}
                    maxLength={4}
                    placeholder="Qisqa"
                    value={newT.short_name || ''}
                    onChange={(e) =>
                      setNewTeamByGroup((prev) => ({
                        ...prev,
                        [g.id]: { ...prev[g.id], short_name: e.target.value },
                      }))
                    }
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAddTeam(g.id)}>
                    <Plus size={15} weight="bold" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <div className="page-stack">
          <form onSubmit={handleSaveSettings} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="section-title">Turnir ma’lumotlari</h2>
            {[
              ['tournament_name', 'Turnir nomi'],
              ['tournament_subtitle', 'Qisqa tavsif'],
              ['current_stage', 'Joriy bosqich'],
              ['venue_name', 'Stadion nomi'],
              ['venue_address', 'Manzil'],
              ['match_duration', 'O‘yin davomiyligi'],
              ['organizer_name', 'Tashkilotchi'],
              ['organizer_phone', 'Telefon'],
              ['telegram_channel', 'Telegram kanal havolasi'],
              ['announcement', 'Bosh sahifa e’loni'],
            ].map(([key, label]) => (
              <div className="field" key={key}>
                <label className="field-label">{label}</label>
                <input
                  className="input"
                  value={settingsForm[key] || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, [key]: e.target.value })}
                />
              </div>
            ))}

            <div className="field">
              <label className="field-label">Turnir qoidalari (har qator alohida)</label>
              <textarea
                className="textarea"
                value={settingsForm.rules_text || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, rules_text: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block">
              <FloppyDisk size={16} weight="duotone" /> Sozlamalarni saqlash
            </button>
          </form>

          <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="section-title">Turnirni noldan boshlash</h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.45 }}>
              Haqiqiy turnir boshlanganda demo natijalar va gollarni bir marta bosishda tozalab, barcha guruh va jamoalarni saqlagan holda yangidan boshlashingiz mumkin.
            </p>
            <button type="button" className="btn btn-danger" onClick={handleResetScores}>
              <ArrowCounterClockwise size={16} weight="bold" /> Demo natijalarni tozalash
            </button>
          </div>
        </div>
      )}

      {editingMatch && (
        <MatchEditorSheet
          match={editingMatch}
          teams={teams}
          groups={groups}
          onClose={() => setEditingMatch(null)}
          onSaved={() => {
            loadDashboard();
            onPublicChange?.();
          }}
          notify={notify}
        />
      )}
    </div>
  );
}
