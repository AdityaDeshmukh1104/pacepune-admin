import { IS_HOSTED_DEMO } from '../data/hostedDemo.js';
import { useEffect, useMemo, useState } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import { fetchTrafficConfig, saveTrafficConfig } from './adminApi.js';
import {
  DotPill,
  KvList,
  NoticeBox,
  PageHead,
  Panel,
  Pill,
  StatTile,
  feedStatusPill,
  formatIstClock,
  formatIstDateTime
} from './ui.jsx';

export function DataHealthScreen({ fleet, catalogue, notices, tomtom, staff, navigate, onRefreshFeeds, onRefreshTomTom }) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [ttConfig, setTtConfig] = useState({ configured: false, maskedKey: '' });
  const [ttSaveMsg, setTtSaveMsg] = useState('');

  useEffect(() => {
    if (!staff) return;
    fetchTrafficConfig()
      .then((res) => setTtConfig({ configured: res.configured, maskedKey: res.maskedKey }))
      .catch(() => {});
  }, [staff]);

  const freshVehicleCount = useMemo(
    () => fleet.vehicles.filter((v) => v.fixAgeSeconds <= 180).length,
    [fleet.vehicles]
  );

  const sources = [
    {
      name: 'PMPML vehicle fixes',
      sub: 'Reclaim City · /api/gtfs/pmpml/live/vehicles.json',
      updated: fleet.feedTime ? formatIstClock(fleet.feedTime, true) : 'Unavailable',
      coverage: fleet.totalCount ? `${fleet.totalCount} vehicles (${freshVehicleCount} ≤180s)` : '0 vehicles',
      target: '180 s snapshot limit',
      pill: feedStatusPill(fleet),
      impact: fleet.status === 'healthy' ? 'Live Fleet & overview active' : 'Live Fleet degraded; catalogue still usable',
      action: () => navigate('live')
    },
    {
      name: 'TomTom Traffic Incidents API v5',
      sub: 'TomTom · /api/traffic/incidents (Pune bbox)',
      updated: tomtom?.fetchedAt ? formatIstClock(tomtom.fetchedAt) : '—',
      coverage: tomtom?.ok ? `${tomtom.incidents?.length || 0} active road incidents` : tomtom?.status === 'unconfigured' ? 'API key not set' : 'Unavailable',
      target: '60 s refresh',
      pill: tomtom?.ok ? <DotPill tone="good">Live</DotPill> : <Pill tone={tomtom?.status === 'unconfigured' ? 'neutral' : 'warn'} mark="○">{tomtom?.status || 'Unavailable'}</Pill>,
      impact: tomtom?.ok ? 'Overlayed on maps + delay predictions' : 'Office-timings delay model runs independently',
      action: () => navigate('incidents')
    },
    {
      name: 'PMPML route & stop catalogue',
      sub: 'Reclaim City · /api/gtfs/pmpml/data/route_stops.json',
      updated: formatIstDateTime(catalogue.fetchedAt),
      coverage: `${catalogue.busRouteCount} bus routes · ${catalogue.stopCount} stops`,
      target: 'On load + offline fallback',
      pill: catalogue.source === 'upstream' ? <DotPill tone="good">Upstream</DotPill> : <Pill tone="warn" mark="▲">{catalogue.source}</Pill>,
      impact: 'Routes & Stops + planner active',
      action: () => navigate('routes')
    },
    {
      name: 'PMPML timetable catalogue',
      sub: 'Reclaim City · /api/gtfs/pmpml/data/timings.json',
      updated: formatIstDateTime(catalogue.fetchedAt),
      coverage: catalogue.hasTimings ? 'Timings joined by route code' : 'Using bundled fallback',
      target: 'Daily schedule sync',
      pill: catalogue.hasTimings ? <DotPill tone="good">Upstream</DotPill> : <Pill tone="violet" mark="◇">Bundled</Pill>,
      impact: 'Operating hours & frequency',
      action: () => navigate('routes')
    },
    {
      name: 'PacePune service notices API',
      sub: IS_HOSTED_DEMO ? 'Browser-local demo notices' : 'Local backend · /api/notices & /api/admin/notices',
      updated: formatIstDateTime(Date.now()),
      coverage: `${notices.filter((n) => n.state === 'published').length} live · ${notices.length} total`,
      target: 'Immediate write + expiry',
      pill: <DotPill tone="good">Operational</DotPill>,
      impact: 'Synced to Rider Alerts screen',
      action: () => navigate('notices')
    },
    {
      name: 'Vehicle speed, fares & occupancy',
      sub: 'Unconfigured / unavailable upstream integrations',
      updated: '—',
      coverage: 'Speed null · Fares operator-link · Crowd demo',
      target: 'Future operator integration',
      pill: <Pill tone="neutral" mark="○">Unavailable</Pill>,
      impact: 'Explicitly marked unavailable / demo in UI',
      action: () => navigate('reports')
    }
  ];

  const healthyCount = [
    fleet.status === 'healthy',
    catalogue.source === 'upstream',
    catalogue.hasTimings,
    true
  ].filter(Boolean).length;

  return (
    <div>
      <PageHead
        title="Data health"
        subtitle="Inspect upstream feed freshness, catalogue provenance, and unconfigured integrations."
        actions={
          <>
            <button type="button" className="btn" onClick={onRefreshFeeds}>
              <AdminIcon name="refresh" size={14} /> Refresh all feeds
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('live')}>
              <AdminIcon name="map" size={14} /> Open live fleet
            </button>
          </>
        }
      />

      <div className="grid four">
        <StatTile
          dark
          title="Healthy live sources"
          value={`${healthyCount} / 4`}
          icon="wifi"
          sub="Speed, fares & crowd remain unconfigured"
          tag={feedStatusPill(fleet)}
        />
        <StatTile
          title="Snapshot age"
          value={fleet.feedAgeSeconds != null ? `${fleet.feedAgeSeconds}s` : '—'}
          icon="clock"
          sub="180s freshness threshold"
          tag={fleet.feedAgeSeconds != null && fleet.feedAgeSeconds <= 180 ? <DotPill tone="good">Fresh</DotPill> : <Pill tone="warn" mark="▲">Check</Pill>}
        />
        <StatTile
          title="Recent GPS fixes"
          value={String(freshVehicleCount)}
          icon="bus"
          sub={`Of ${fleet.totalCount} decoded vehicles`}
          tag={<Pill tone="neutral">≤ 180s fix</Pill>}
        />
        <StatTile
          title="Catalogue source"
          value={catalogue.source === 'upstream' ? 'Live' : catalogue.source}
          icon="route"
          sub={`${catalogue.directionCount} direction records`}
          tag={<Pill tone={catalogue.source === 'upstream' ? 'good' : 'warn'}>{catalogue.source}</Pill>}
        />
      </div>

      <div className="gap-top">
        <Panel title="Source inventory" subtitle="Every source reports its real status and provenance">
          <table className="table airy row-height">
            <thead>
              <tr>
                <th>Source</th>
                <th>Last update</th>
                <th>Coverage</th>
                <th>Target</th>
                <th>State</th>
                <th>Impact</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((src) => (
                <tr key={src.name} className="clickable" onClick={src.action}>
                  <td>
                    <strong>{src.name}</strong>
                    <small>{src.sub}</small>
                  </td>
                  <td>{src.updated}</td>
                  <td>{src.coverage}</td>
                  <td>{src.target}</td>
                  <td>{src.pill}</td>
                  <td>{src.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="gap-top split">
        <Panel title="Outage & degraded behavior" subtitle="How the workspace isolates failures">
          <div className="panel-body">
            <NoticeBox
              tone={fleet.status === 'healthy' ? 'good' : 'warn'}
              icon={fleet.status === 'healthy' ? 'checkcircle' : 'alert'}
            >
              {fleet.status === 'healthy'
                ? 'PMPML vehicle snapshot is healthy. Individual vehicle GPS ages remain visible per bus on Live Fleet.'
                : `Current vehicle feed state is "${fleet.status}". Routes & Stops, Service Notices, and Commute Planner remain fully operational.`}
            </NoticeBox>
          </div>
        </Panel>

        <Panel title="TomTom Traffic Incidents API v5" subtitle="Configure API key for live Pune road incidents & delay fusion">
          <div className="panel-body">
            <KvList
              pairs={[
                ['Key status', ttConfig.configured ? `Configured (${ttConfig.maskedKey})` : 'Not configured'],
                ['Live incidents', tomtom?.ok ? `${tomtom.incidents?.length || 0} active` : tomtom?.status || 'Unconfigured'],
                ['Fallback behavior', 'Office-timings delay model stays active']
              ]}
            />
            {!IS_HOSTED_DEMO && staff?.permissions?.draftNotices && (
              <form
                className="field-space"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setTtSaveMsg('');
                  try {
                    const res = await saveTrafficConfig(apiKeyInput);
                    setTtConfig({ configured: res.configured, maskedKey: res.maskedKey });
                    setApiKeyInput('');
                    setTtSaveMsg(res.configured ? 'TomTom API key saved. Refreshing incidents…' : 'TomTom API key cleared.');
                    onRefreshTomTom?.();
                  } catch (err) {
                    setTtSaveMsg(err.message || 'Could not save key');
                  }
                }}
              >
                <label className="form-field">
                  TomTom API key (or set TOMTOM_API_KEY env var)
                  <div className="actions">
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder="Paste TomTom Traffic API key…"
                      style={{ flex: 1 }}
                    />
                    <button type="submit" className="btn primary">Save</button>
                  </div>
                </label>
                {ttSaveMsg && <p className="mini muted" style={{ marginTop: 6 }}>{ttSaveMsg}</p>}
              </form>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function ReportsScreen({ fleet, catalogue, notices, staff, navigate }) {
  function exportOperationalSnapshot() {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: staff ? { name: staff.name, role: staff.roleLabel } : null,
      fleet: {
        status: fleet.status,
        source: fleet.source,
        feedTime: fleet.feedTime,
        feedAgeSeconds: fleet.feedAgeSeconds,
        totalReporting: fleet.totalCount,
        recentCount: fleet.recentCount
      },
      catalogue: {
        source: catalogue.source,
        busRouteCount: catalogue.busRouteCount,
        metroLineCount: catalogue.metroLineCount,
        directionCount: catalogue.directionCount,
        stopCount: catalogue.stopCount
      },
      notices: notices.map((n) => ({
        id: n.id,
        state: n.state,
        severity: n.severity,
        operator: n.operator,
        routes: n.routes,
        title: n.title,
        startsAt: n.startsAt,
        endsAt: n.endsAt,
        auditLog: n.auditLog
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pacepune-ops-snapshot-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const boundaryRows = [
    ['PMPML live GPS & stop ETAs', 'Live upstream (Reclaim City)', 'Read-only snapshot; speed field unavailable in feed'],
    ['PMPML route stops & timings', 'Live / Cached / Bundled', 'Catalogue read-only; no central fare table'],
    ['Service notices & audit log', IS_HOSTED_DEMO ? 'Browser-local demo' : 'Live backend (/api/notices)', IS_HOSTED_DEMO ? 'Rider Alerts in this browser reads the local sample list' : 'Staff auth enforced; rider Alerts screen reads active list'],
    ['Metro positions & crowd levels', 'Bundled demo fixtures', 'Live train telemetry and occupancy not yet integrated'],
    ['Rider profiles, demo tickets & feedback', 'Device-local only (localStorage)', 'Never counted as production accounts, tickets, or revenue']
  ];

  return (
    <div>
      <PageHead
        title="Reports and boundaries"
        subtitle="Export live operational snapshots and verify which surfaces use real feeds versus demo fixtures."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('feeds')}>
              <AdminIcon name="wifi" size={14} /> Data health
            </button>
            <button type="button" className="btn primary" onClick={exportOperationalSnapshot}>
              <AdminIcon name="download" size={14} /> Export JSON snapshot
            </button>
          </>
        }
      />

      <div className="split form">
        <Panel title="Integration & demo boundary registry" subtitle="Required operational transparency">
          <table className="table airy">
            <thead>
              <tr>
                <th>Surface / capability</th>
                <th>Current backing</th>
                <th>Operational boundary</th>
              </tr>
            </thead>
            <tbody>
              {boundaryRows.map(([surface, backing, note]) => (
                <tr key={surface}>
                  <td><strong>{surface}</strong></td>
                  <td>
                    <Pill tone={backing.includes('Live') ? 'good' : backing.includes('demo') || backing.includes('local') ? 'warn' : 'neutral'}>
                      {backing}
                    </Pill>
                  </td>
                  <td><small>{note}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <div className="stack">
          <Panel title="Current snapshot summary" subtitle="Included in JSON export">
            <div className="panel-body">
              <KvList
                pairs={[
                  ['Fleet status', `${fleet.status} (${fleet.totalCount} vehicles)`],
                  ['Catalogue provenance', `${catalogue.source} (${catalogue.busRouteCount} routes)`],
                  ['Published notices', String(notices.filter((n) => n.state === 'published').length)],
                  ['Total notice audit events', String(notices.reduce((s, n) => s + (n.auditLog?.length || 0), 0))],
                  ['Operator', staff ? `${staff.name} (${staff.roleLabel})` : 'Not signed in']
                ]}
              />
              <div className="divider" />
              <button type="button" className="btn primary" style={{ width: '100%' }} onClick={exportOperationalSnapshot}>
                <AdminIcon name="download" size={14} /> Download operational snapshot
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function RolesAccessScreen({ staff, accounts, notices, onSwitchStaff, onLogout, navigate }) {
  const [selectedId, setSelectedId] = useState(staff?.id || 'arjun');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedAccount = accounts.find((a) => a.id === selectedId) || accounts[0];
  const recentAudit = useMemo(
    () =>
      notices
        .flatMap((n) => (n.auditLog || []).map((a) => ({ ...a, noticeId: n.id })))
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 8),
    [notices]
  );

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSwitchStaff(selectedId, pin);
      setPin('');
    } catch (err) {
      setError(err.message || 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHead
        title="Roles and access"
        subtitle="Protected staff authentication and permission boundaries for Service Notices."
        actions={
          <>
            <button type="button" className="btn" onClick={() => navigate('notices')}>
              <AdminIcon name="bell" size={14} /> Draft rider alert
            </button>
            {staff && (
              <button type="button" className="btn" onClick={onLogout}>
                Sign out
              </button>
            )}
          </>
        }
      />

      <div style={{ marginBottom: 12 }}>
        <NoticeBox icon="lock">
          <strong>{IS_HOSTED_DEMO ? 'Simulated staff roles.' : 'Backend-enforced RBAC.'}</strong> Publishing, scheduling, expiring, and archiving notices require the <b>Operations lead</b> role.
        </NoticeBox>
      </div>

      <div className="split form">
        <div className="stack">
          <Panel title="Permission matrix" subtitle="Enforced by server/noticesApi.js">
            <table className="table airy row-height">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>View ops</th>
                  <th>Draft notices</th>
                  <th>Publish / expire</th>
                  <th>Compare scenarios</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Operations lead', 'Arjun Shah', '✓', '✓', '✓', '✓'],
                  ['Dispatcher', 'Nisha Kulkarni', '✓', '✓', 'Approval required', '—'],
                  ['Mobility planner', 'Devika Patil', '✓', '—', '—', '✓'],
                  ['Observer', 'Meera Joshi', '✓', '—', '—', '—']
                ].map(([role, person, viewOps, draft, pub, plan]) => (
                  <tr key={role} className={staff?.roleLabel === role ? 'selected' : ''}>
                    <td><strong>{role}</strong><small>{person}</small></td>
                    <td>{viewOps}</td>
                    <td>{draft}</td>
                    <td>{pub}</td>
                    <td>{plan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel title="Staff audit log" subtitle="Latest notice actions across all roles">
            <div className="panel-body">
              <div className="history">
                {recentAudit.map((evt) => (
                  <div key={evt.id} className="event">
                    <i />
                    <div>
                      <strong>{evt.noticeId} · {evt.action.replace(/_/g, ' ')}</strong>
                      <small>{evt.actorName} ({evt.actorRole}) — {evt.note}</small>
                    </div>
                    <small>{formatIstDateTime(evt.timestamp)}</small>
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </div>

        <Panel title="Staff sign-in & role switcher" subtitle="Authenticate with staff account PIN to test permissions">
          <div className="panel-body">
            {staff && (
              <div style={{ marginBottom: 12 }}>
                <NoticeBox tone="good" icon="checkcircle">
                  Signed in as <strong>{staff.name}</strong> ({staff.roleLabel}).
                </NoticeBox>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <label className="form-field">
                Staff account
                <select value={selectedId} onChange={(e) => { setSelectedId(e.target.value); setError(''); }}>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} · {acc.roleLabel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field field-space">
                Staff PIN
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 4-digit PIN"
                />
                <small>
                  Demo PINs — Arjun (Lead): <code>5678</code> · Nisha (Dispatcher): <code>1234</code> · Devika (Planner): <code>2468</code> · Meera (Observer): <code>0000</code>
                </small>
              </label>

              {error && (
                <div className="field-space">
                  <NoticeBox tone="bad" icon="alert">{error}</NoticeBox>
                </div>
              )}

              <div className="actions field-space">
                <button type="submit" className="btn primary" disabled={busy || !pin}>
                  {busy ? 'Signing in…' : `Sign in as ${selectedAccount?.name || 'staff'}`}
                </button>
              </div>
            </form>
          </div>
        </Panel>
      </div>
    </div>
  );
}
