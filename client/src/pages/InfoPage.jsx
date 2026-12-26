import { useEffect, useState } from 'react';
import { MapPin, Phone, Trophy, UsersThree, TelegramLogo, Clock } from '@phosphor-icons/react';
import { apiFetch } from '../lib/api.js';
import TeamBadge from '../components/TeamBadge.jsx';

export default function InfoPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/tournament')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading && !data) {
    return (
      <div className="page-stack">
        <div className="skeleton" style={{ height: 180 }} />
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  const s = data?.settings || {};
  const summary = data?.summary || {};
  const groups = data?.groups || [];
  const ruleLines = (s.rules_text || '').split('\n').filter((l) => l.trim());

  return (
    <div className="page-stack">
      <div className="section-head">
        <h1 className="section-title" style={{ fontSize: 21 }}>Turnir haqida</h1>
      </div>

      {/* Overview card */}
      <div className="card card-padded">
        <div style={{ display: 'flex', alignItems: 'center', gap: 13, marginBottom: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #072047 0%, #0b63f6 100%)',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              boxShadow: '0 8px 20px -6px rgba(11, 99, 246, 0.45)',
            }}
          >
            <Trophy size={24} weight="fill" />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.025em' }}>
              {s.tournament_name || 'Qishloq Kubogi 2026'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-2)' }}>
              {s.tournament_subtitle || 'An’anaviy qishloq futbol turniri'}
            </div>
          </div>
        </div>

        <div className="card" style={{ boxShadow: 'none', borderRadius: 18 }}>
          <div className="info-row">
            <span className="info-key">Bosqich</span>
            <span className="info-val">{s.current_stage || 'Guruh bosqichi'}</span>
          </div>
          <div className="info-row">
            <span className="info-key">Ishtirokchi jamoalar</span>
            <span className="info-val tabular">{summary.total_teams || 19} ta ({summary.total_groups || 4} guruh)</span>
          </div>
          <div className="info-row">
            <span className="info-key">Pley-offga chiqish</span>
            <span className="info-val">Har guruhdan {s.qualify_count || 2} ta jamoa</span>
          </div>
          <div className="info-row">
            <span className="info-key">Pley-off formati</span>
            <span className="info-val">Bitta o‘yindan (olimpiya tizimi)</span>
          </div>
          <div className="info-row">
            <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={15} weight="duotone" color="var(--accent)" /> O‘yin davomiyligi
            </span>
            <span className="info-val">{s.match_duration || '2 × 15 daqiqa'}</span>
          </div>
          <div className="info-row">
            <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={15} weight="duotone" color="var(--accent)" /> Stadion
            </span>
            <span className="info-val">{s.venue_name || 'Qishloq markaziy stadioni'}</span>
          </div>
        </div>
      </div>

      {/* Rules */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">Turnir qoidalari</h2>
        </div>
        <div className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ruleLines.map((line, i) => (
            <div key={i} style={{ fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.5 }}>
              {line}
            </div>
          ))}
        </div>
      </section>

      {/* Groups & Teams directory */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">Ishtirokchi guruhlar</h2>
          <span className="section-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <UsersThree size={14} weight="duotone" /> {summary.total_teams || 19} jamoa
          </span>
        </div>
        <div className="grid-2">
          {groups.map((g) => (
            <div className="card" key={g.group_id}>
              <div className="standings-head">
                <h3 className="standings-title">{g.name}</h3>
                <span className="badge-soft accent">{g.teams_count} jamoa</span>
              </div>
              {g.teams.map((t, i) => (
                <div className="info-row" key={t.id} style={{ padding: '10px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <span className="tabular" style={{ width: 18, fontSize: 12, color: 'var(--ink-3)', fontWeight: 700 }}>
                      {i + 1}.
                    </span>
                    <TeamBadge team={t} size={24} />
                    <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t.name}</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="section-block">
        <div className="section-head">
          <h2 className="section-title">Tashkilotchi bilan aloqa</h2>
        </div>
        <div className="card">
          <div className="info-row">
            <span className="info-key">Mas’ul</span>
            <span className="info-val">{s.organizer_name || 'Turnir tashkiliy qo‘mitasi'}</span>
          </div>
          {s.venue_address && (
            <div className="info-row">
              <span className="info-key">Manzil</span>
              <span className="info-val">{s.venue_address}</span>
            </div>
          )}
          {s.organizer_phone && (
            <div className="info-row">
              <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Phone size={15} weight="duotone" color="var(--accent)" /> Telefon
              </span>
              <a className="info-val tabular" href={`tel:${s.organizer_phone.replace(/\s+/g, '')}`} style={{ color: 'var(--accent)' }}>
                {s.organizer_phone}
              </a>
            </div>
          )}
          {s.telegram_channel && (
            <div className="info-row">
              <span className="info-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <TelegramLogo size={15} weight="duotone" color="var(--accent)" /> Telegram
              </span>
              <a className="info-val" href={s.telegram_channel} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
                Kanalga o‘tish
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
