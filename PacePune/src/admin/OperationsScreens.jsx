import { useMemo, useState } from 'react';
import { AdminIcon } from './AdminIcons.jsx';
import { Pune3DMap } from '../components/Pune3DMap.jsx';
import {
  DotPill,
  KvList,
  NoticeBox,
  PageHead,
  Panel,
  Pill,
  RouteBadge,
  StatTile,
  feedStatusPill,
  formatAge,
  formatIstClock,
  formatIstDateTime,
  statePill
} from './ui.jsx';
import { compassLabel } from '../utils/osmRouting.js';
import { OFFICE_TIME_WINDOWS } from '../utils/trafficPredictor.js';

export function OverviewScreen({
  fleet,
  catalogue,
  notices,
  tomtom,
  trafficForecast,
  officeWindow,
  setOfficeWindow,
  navigate,
  onRefreshFeeds
}) {
  const [mapMode, setMapMode] = useState('all');
  const [showTraffic, setShowTraffic] = useState(true);

  const activeNotices = useMemo(
    () => notices.filter((n) => n.state === 'published' || n.state === 'pending_review' || n.state === 'scheduled'),
    [notices]
  );

  const routeSummary = useMemo(() => {
    const byRoute = new Map();
    for (const v of fleet.vehicles) {
      const entry = byRoute.get(v.routeNumber) || {
        routeNumber: v.routeNumber,
        count: 0,
        evCount: 0,
        acCount: 0,
        maxAge: 0,
        workingCode: v.workingCode
      };
      entry.count += 1;
      if (v.busType === 'electric') entry.evCount += 1;
      if (v.busType === 'ac') entry.acCount += 1;
      entry.maxAge = Math.max(entry.maxAge, v.fixAgeSeconds ?? 0);
      byRoute.set(v.routeNumber, entry);
    }

    const timingByNumber = new Map();
    for (const svc of catalogue.services) {
      if (svc.mode === 'bus' && !timingByNumber.has(svc.number)) {
        timingByNumber.set(svc.number, svc);
      }
    }

    return [...byRoute.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((item) => {
        const svc = timingByNumber.get(item.routeNumber);
        return {
          ...item,
          corridor: svc ? `${svc.from} → ${svc.to}` : 'Upstream route code ' + item.workingCode,
          freq: svc?.timing?.freq || 'Unavailable',
          hours: svc?.timing?.first && svc?.timing?.last ? `${svc.timing.first}–${svc.timing.last}` : 'Unavailable'
        };
      });
  }, [fleet.vehicles, catalogue.services]);

  const reportingRouteCount = useMemo(
    () => new Set(fleet.vehicles.map((v) => v.routeNumber)).size,
    [fleet.vehicles]
  );

  const heroValue = fleet.loading
    ? '…'
    : fleet.status === 'unavailable'
      ? 'Unavailable'
      : fleet.status === 'empty'
        ? '0'
        : String(fleet.totalCount);

  const heroSub = fleet.status === 'unavailable'
    ? 'No current data from Reclaim City'
    : fleet.status === 'stale'
      ? `Snapshot stale (${fleet.feedAgeSeconds}s old) · ${fleet.recentCount} recent`
      : fleet.status === 'empty'
        ? 'Feed reachable · 0 vehicles reporting'
        : `Across ${reportingRouteCount} active PMPML routes`;

  return (
    <div>
      <PageHead
        title="Network overview"
        subtitle="Live PMPML fleet telemetry, catalogue provenance, and rider service notices across Pune."
        actions={
          <>
            <button type="button" className="btn" onClick={onRefreshFeeds}>
              <AdminIcon name="refresh" size={14} />
              Refresh feeds
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('live')}>
              <AdminIcon name="map" size={14} />
              Open live fleet
            </button>
          </>
        }
      />

      <div className="grid four">
        <StatTile
          dark
          title="Reporting vehicles"
          value={heroValue}
          icon="bus"
          sub={heroSub}
          tag={
            fleet.status === 'healthy' ? (
              <Pill tone="lime">{reportingRouteCount} routes</Pill>
            ) : (
              feedStatusPill(fleet)
            )
          }
        />
        <StatTile
          title="Service notices"
          value={String(notices.filter((n) => n.state === 'published').length)}
          unit="live"
          icon="bell"
          sub={`${notices.filter((n) => n.state === 'pending_review').length} awaiting review · ${notices.filter((n) => n.state === 'scheduled').length} scheduled`}
          tag={
            <button type="button" className="link" onClick={() => navigate('notices')}>
              View queue <AdminIcon name="chevron" size={13} />
            </button>
          }
        />
        <StatTile
          title="Catalogue routes"
          value={String(catalogue.busRouteCount)}
          unit={`+ ${catalogue.metroLineCount} Metro`}
          icon="route"
          sub={`${catalogue.directionCount} patterns · ${catalogue.stopCount} stops`}
          tag={
            <button type="button" className="link" onClick={() => navigate('routes')}>
              {catalogue.source === 'upstream' ? 'Upstream' : catalogue.source === 'cached' ? 'Cached' : 'Bundled'}{' '}
              <AdminIcon name="chevron" size={13} />
            </button>
          }
        />
        <StatTile
          title="Feed freshness"
          value={fleet.feedTime ? `${fleet.feedAgeSeconds}s` : '—'}
          icon="wifi"
          sub={fleet.feedTime ? `Snapshot ${formatIstClock(fleet.feedTime, true)}` : 'No current snapshot'}
          tag={
            <button type="button" className="link" onClick={() => navigate('feeds')}>
              Data health <AdminIcon name="chevron" size={13} />
            </button>
          }
        />
      </div>

      <div className="gap-top split narrow">
        <Panel
          title="Service map"
          subtitle={
            fleet.feedTime
              ? `PMPML buses and Metro lines · snapshot at ${formatIstClock(fleet.feedTime, true)}`
              : 'Pune Metro reference geometry · PMPML live positions unavailable'
          }
          action={
            <div className="actions">
              <button
                type="button"
                className={`tab ${showTraffic ? 'on' : ''}`}
                onClick={() => setShowTraffic((v) => !v)}
              >
                {showTraffic ? 'Traffic & delays: On' : 'Traffic & delays: Off'}
              </button>
              <button type="button" className="link" onClick={() => navigate('live')}>
                Expand fleet map <AdminIcon name="chevron" size={13} />
              </button>
            </div>
          }
          foot={
            <>
              <div className="legend">
                <span><i style={{ '--key': '#227759' }} className="circle" /> Normal CNG</span>
                <span><i style={{ '--key': '#15803D' }} className="circle" /> Electric EV</span>
                <span><i style={{ '--key': '#0284C7' }} className="circle" /> AC Bus</span>
                <span><i style={{ '--key': '#c97a2b' }} /> Office delay</span>
                <span><i style={{ '--key': '#a04034' }} /> Heavy / TomTom</span>
              </div>
              <div className="tabs">
                {[['all', 'All modes'], ['bus', 'Bus'], ['metro', 'Metro']].map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    className={`tab ${mapMode === id ? 'on' : ''}`}
                    onClick={() => setMapMode(id)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </>
          }
        >
          <div className="panel-body">
            <Pune3DMap
              modeFilter={mapMode}
              liveBuses={fleet.vehicles}
              trafficCorridors={showTraffic ? trafficForecast?.corridors : null}
              trafficIncidents={showTraffic ? tomtom?.incidents : null}
              height="350px"
              onSelectBus={(bus) => navigate('live', { selectedVehicleId: bus.id, routeFilter: bus.routeNumber })}
              onSelectStop={(stop) => navigate('routes', { routeQuery: stop.name })}
              onSelectTrafficIncident={() => navigate('incidents')}
            />
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="Requires attention"
            subtitle="Feed anomalies and active/pending notices"
            action={
              <button type="button" className="link" onClick={() => navigate('notices')}>
                Open queue <AdminIcon name="chevron" size={13} />
              </button>
            }
          >
            <div className="panel-body">
              {fleet.status !== 'healthy' && !fleet.loading && (
                <button
                  type="button"
                  className="listrow listrow-btn"
                  onClick={() => navigate('feeds')}
                >
                  <span className="boxicon"><AdminIcon name="offline" size={16} /></span>
                  <div className="grow">
                    <strong>
                      {fleet.status === 'stale'
                        ? 'PMPML vehicle snapshot is stale'
                        : fleet.status === 'empty'
                          ? 'Zero reporting vehicles in snapshot'
                          : 'PMPML vehicle feed unavailable'}
                    </strong>
                    <small>{fleet.error}</small>
                  </div>
                  {feedStatusPill(fleet)}
                </button>
              )}

              {activeNotices.slice(0, 4).map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  className="listrow listrow-btn"
                  onClick={() => navigate('notice-detail', { noticeId: notice.id })}
                >
                  <span className="boxicon">
                    <AdminIcon name={notice.severity === 'high' ? 'alert' : 'bell'} size={16} />
                  </span>
                  <div className="grow">
                    <strong>{notice.title}</strong>
                    <small>
                      {notice.id} · {notice.routes?.length ? `Routes ${notice.routes.join(', ')}` : notice.line || notice.operator}
                    </small>
                  </div>
                  {statePill(notice.state)}
                </button>
              ))}

              {fleet.status === 'healthy' && activeNotices.length === 0 && (
                <div className="listrow">
                  <div className="grow">
                    <strong>All monitored feeds nominal</strong>
                    <small>No pending or published service notices right now.</small>
                  </div>
                  <DotPill tone="good">Nominal</DotPill>
                </div>
              )}
            </div>
          </Panel>

          <Panel
            title="Office-timings & TomTom delay forecast"
            subtitle={`${trafficForecast?.phase || 'Weekday'} · ${trafficForecast?.evaluatedClock || ''}`}
            action={
              tomtom?.ok ? (
                <DotPill tone="good">TomTom · {tomtom.incidents.length}</DotPill>
              ) : (
                <button type="button" className="link" onClick={() => navigate('feeds')}>
                  {tomtom?.status === 'unconfigured' ? 'Add TomTom key' : 'TomTom offline'} <AdminIcon name="chevron" size={12} />
                </button>
              )
            }
          >
            <div className="panel-body">
              <div style={{ marginBottom: 8 }}>
                <select
                  aria-label="Office timing window"
                  value={officeWindow}
                  onChange={(e) => setOfficeWindow(e.target.value)}
                  style={{
                    width: '100%',
                    height: 30,
                    padding: '0 8px',
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    background: '#f7faf6',
                    fontSize: 11,
                    fontWeight: 630
                  }}
                >
                  {OFFICE_TIME_WINDOWS.map((w) => (
                    <option key={w.id} value={w.id}>{w.label}</option>
                  ))}
                </select>
              </div>
              {(trafficForecast?.corridors || []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="listrow listrow-btn"
                  onClick={() => navigate('live', { routeFilter: c.routes[0] })}
                >
                  <RouteBadge number={c.routes[0]} />
                  <div className="grow">
                    <strong>{c.name}</strong>
                    <small>{c.activeDirection} · {c.officeDelayMin}m office{c.tomtomDelayMin ? ` + ${c.tomtomDelayMin}m TomTom` : ''}</small>
                  </div>
                  <Pill tone={c.level === 'high' ? 'bad' : c.level === 'moderate' ? 'warn' : 'good'}>
                    +{c.totalDelayMin} min
                  </Pill>
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <div className="gap-top">
        <Panel
          title="Reporting routes summary"
          subtitle="Derived from live PMPML snapshot joined with timings & route catalogue"
          action={
            <button type="button" className="link" onClick={() => navigate('routes')}>
              Full route catalogue <AdminIcon name="chevron" size={13} />
            </button>
          }
        >
          {routeSummary.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Primary corridor</th>
                  <th>Reporting buses</th>
                  <th>Fleet mix</th>
                  <th>Published schedule</th>
                  <th>Max fix age</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {routeSummary.map((row) => (
                  <tr key={row.routeNumber}>
                    <td>
                      <RouteBadge
                        number={row.routeNumber}
                        onClick={() => navigate('routes', { routeQuery: row.routeNumber })}
                      />
                    </td>
                    <td>
                      <strong>{row.corridor}</strong>
                      <small>Working code {row.workingCode || '—'}</small>
                    </td>
                    <td><strong>{row.count}</strong></td>
                    <td>
                      {row.evCount > 0 && <Pill tone="good">{row.evCount} EV</Pill>}{' '}
                      {row.acCount > 0 && <Pill tone="violet">{row.acCount} AC</Pill>}{' '}
                      {row.count - row.evCount - row.acCount > 0 && (
                        <Pill tone="neutral">{row.count - row.evCount - row.acCount} CNG</Pill>
                      )}
                    </td>
                    <td>
                      <strong>{row.hours}</strong>
                      <small>{row.freq}</small>
                    </td>
                    <td>{formatAge(row.maxAge)}</td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className="link"
                          onClick={() => navigate('routes', { routeQuery: row.routeNumber })}
                        >
                          Stops <AdminIcon name="chevron" size={12} />
                        </button>
                        <button
                          type="button"
                          className="link"
                          onClick={() => navigate('live', { routeFilter: row.routeNumber })}
                        >
                          Map <AdminIcon name="chevron" size={12} />
                        </button>
                        <button
                          type="button"
                          className="link"
                          onClick={() => navigate('notice-draft', { prefillRoute: row.routeNumber })}
                        >
                          Notice <AdminIcon name="chevron" size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="panel-body">
              <NoticeBox tone={fleet.status === 'unavailable' ? 'bad' : 'warn'} icon="offline">
                <strong>No live route summary available.</strong>{' '}
                {fleet.error || 'Routes and stops remain accessible in the Routes & Stops view.'}
              </NoticeBox>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function LiveFleetScreen({ fleet, catalogue, tomtom, trafficForecast, navigate, initialContext, onRefreshFeeds }) {
  const [routeFilter, setRouteFilter] = useState(initialContext?.routeFilter || '');
  const [busTypeFilter, setBusTypeFilter] = useState('all');
  const [freshnessFilter, setFreshnessFilter] = useState('all');
  const [mapMode, setMapMode] = useState('all');
  const [showTraffic, setShowTraffic] = useState(true);
  const [selectedId, setSelectedId] = useState(initialContext?.selectedVehicleId || null);
  const [followMode, setFollowMode] = useState(Boolean(initialContext?.follow));
  const [mapBearing, setMapBearing] = useState(0);

  const filteredVehicles = useMemo(() => {
    const q = routeFilter.trim().toLowerCase();
    return fleet.vehicles.filter((v) => {
      if (busTypeFilter !== 'all' && v.busType !== busTypeFilter) return false;
      if (freshnessFilter === 'recent' && v.fixAgeSeconds > 180) return false;
      if (q) {
        const hay = `${v.routeNumber} ${v.vehicleLabel} ${v.workingCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [fleet.vehicles, routeFilter, busTypeFilter, freshnessFilter]);

  const selectedVehicle = useMemo(
    () => filteredVehicles.find((v) => v.id === selectedId) || filteredVehicles[0] || null,
    [filteredVehicles, selectedId]
  );

  const matchedService = useMemo(() => {
    if (!selectedVehicle) return null;
    return (
      catalogue.services.find((s) => s.routeCode === selectedVehicle.workingCode && s.directionIndex === 0) ||
      catalogue.services.find((s) => s.mode === 'bus' && s.number === selectedVehicle.routeNumber) ||
      null
    );
  }, [selectedVehicle, catalogue.services]);

  const upcomingStops = useMemo(() => {
    if (!selectedVehicle?.stopEtas?.length || !matchedService) return [];
    return selectedVehicle.stopEtas
      .map(([idx, epoch]) => ({
        stop: matchedService.stops.find((st) => st.stopIndex === idx),
        epoch
      }))
      .filter((x) => x.stop)
      .slice(0, 6);
  }, [selectedVehicle, matchedService]);

  return (
    <div>
      <PageHead
        title="Live fleet"
        subtitle="Read-only PMPML GPS snapshot paired with searchable vehicle table and catalogue predictions."
        actions={
          <>
            <button type="button" className="btn" onClick={onRefreshFeeds}>
              <AdminIcon name="refresh" size={14} /> Refresh snapshot
            </button>
            <button type="button" className="btn" onClick={() => navigate('feeds')}>
              <AdminIcon name="wifi" size={14} /> Data health
            </button>
            <button type="button" className="btn primary" onClick={() => navigate('routes', { routeQuery: routeFilter })}>
              <AdminIcon name="route" size={14} /> Routes & stops
            </button>
          </>
        }
      />

      {fleet.status !== 'healthy' && !fleet.loading && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox
            tone={fleet.status === 'unavailable' ? 'bad' : 'warn'}
            icon="alert"
            action={
              <button type="button" className="link" onClick={() => navigate('feeds')}>
                Inspect feed health <AdminIcon name="chevron" size={13} />
              </button>
            }
          >
            <strong>
              {fleet.status === 'stale'
                ? 'Stale snapshot'
                : fleet.status === 'empty'
                  ? 'Zero reporting vehicles'
                  : 'Feed unavailable'}
            </strong>{' '}
            · {fleet.error} Catalogue routes remain available in Routes & Stops.
          </NoticeBox>
        </div>
      )}

      <div className="split narrow">
        <div className="stack">
          <Panel
            title="Vehicle locations"
            subtitle={`Showing ${filteredVehicles.length} of ${fleet.totalCount} vehicles · Feed age: ${
              fleet.feedAgeSeconds != null ? `${fleet.feedAgeSeconds}s` : 'Unavailable'
            }`}
            action={
              <div className="actions">
                <div className="tabs">
                  {[['all', 'All fixes'], ['recent', '≤ 180s only']].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      className={`tab ${freshnessFilter === id ? 'on' : ''}`}
                      onClick={() => setFreshnessFilter(id)}
                    >
                      {lbl}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`tab ${showTraffic ? 'on' : ''}`}
                    onClick={() => setShowTraffic((v) => !v)}
                  >
                    Traffic
                  </button>
                </div>
                {selectedVehicle && (
                  <button
                    type="button"
                    className={`btn ${followMode ? 'lime' : 'primary'}`}
                    onClick={() => setFollowMode((v) => !v)}
                  >
                    <AdminIcon name="bus" size={14} />
                    {followMode ? 'Exit 3D follow' : 'Follow in 3D'}
                  </button>
                )}
              </div>
            }
            foot={
              <>
                <div className="legend">
                  <span><i style={{ '--key': '#34B823' }} className="circle" /> Normal CNG</span>
                  <span><i style={{ '--key': '#15803D' }} className="circle" /> Electric EV</span>
                  <span><i style={{ '--key': '#0284C7' }} className="circle" /> AC Bus</span>
                  <span><i style={{ '--key': '#2f8f8f' }} /> Aqua</span>
                  <span><i style={{ '--key': '#775a9b' }} /> Purple</span>
                </div>
                <div className="tabs">
                  {[['all', 'All'], ['bus', 'PMPML'], ['metro', 'Pune Metro']].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      className={`tab ${mapMode === id ? 'on' : ''}`}
                      onClick={() => setMapMode(id)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </>
            }
          >
            <div className="panel-body">
              <div style={{ position: 'relative' }}>
                {followMode && selectedVehicle && (
                  <div className="admin-track-hud">
                    <div className="flex">
                      <RouteBadge number={selectedVehicle.routeNumber} />
                      <strong>{selectedVehicle.vehicleLabel}</strong>
                      <span style={{ opacity: 0.8 }}>
                        · {compassLabel(selectedVehicle.bearing)} {Math.round(selectedVehicle.bearing || 0)}° · Cam {Math.round(mapBearing)}°
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn lime"
                      style={{ height: 26, padding: '0 10px' }}
                      onClick={() => setFollowMode(false)}
                    >
                      Exit 3D follow
                    </button>
                  </div>
                )}
                <Pune3DMap
                  key={followMode && selectedVehicle ? `track-${selectedVehicle.id}` : 'fleet-explore'}
                  modeFilter={mapMode}
                  liveBuses={filteredVehicles}
                  busRouteFilter={routeFilter.trim()}
                  trackedBusId={selectedVehicle?.id}
                  trackingMode={followMode && Boolean(selectedVehicle)}
                  detailedStreets={followMode && Boolean(selectedVehicle)}
                  trafficCorridors={showTraffic && !followMode ? trafficForecast?.corridors : null}
                  trafficIncidents={showTraffic && !followMode ? tomtom?.incidents : null}
                  height="430px"
                  onSelectBus={(bus) => setSelectedId(bus.id)}
                  onSelectStop={(stop) => navigate('routes', { routeQuery: stop.name })}
                  onSelectTrafficIncident={(inc) =>
                    navigate('notice-draft', {
                      prefillRoute: inc.roadNumbers?.[0] || '',
                      prefillDirection: inc.from && inc.to ? `${inc.from} → ${inc.to}` : 'Both directions'
                    })
                  }
                  onBearingChange={setMapBearing}
                />
              </div>
            </div>
          </Panel>

          <Panel
            title="Fleet table"
            subtitle="Filter by route, registration, or vehicle type"
            action={
              <div className="actions">
                <input
                  type="search"
                  placeholder="Route or reg (e.g. 165, MH12)"
                  value={routeFilter}
                  onChange={(e) => setRouteFilter(e.target.value)}
                  style={{
                    height: 30,
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    background: '#f7faf6',
                    fontSize: 11,
                    width: 210
                  }}
                />
                <div className="tabs">
                  {[['all', 'All'], ['electric', 'EV'], ['ac', 'AC'], ['normal', 'CNG']].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      className={`tab ${busTypeFilter === id ? 'on' : ''}`}
                      onClick={() => setBusTypeFilter(id)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Route</th>
                    <th>Type</th>
                    <th>Heading</th>
                    <th>GPS fix age</th>
                    <th>Predictions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVehicles.slice(0, 120).map((bus) => (
                    <tr
                      key={bus.id}
                      className={`clickable ${bus.id === selectedVehicle?.id ? 'selected' : ''}`}
                      onClick={() => setSelectedId(bus.id)}
                    >
                      <td>
                        <strong>{bus.vehicleLabel}</strong>
                        <small>{bus.workingCode || 'No working code'}</small>
                      </td>
                      <td><RouteBadge number={bus.routeNumber} /></td>
                      <td>
                        <Pill tone={bus.busType === 'electric' ? 'good' : bus.busType === 'ac' ? 'violet' : 'neutral'}>
                          {bus.busType === 'electric' ? 'Electric EV' : bus.busType === 'ac' ? 'AC' : 'Normal CNG'}
                        </Pill>
                      </td>
                      <td>{compassLabel(bus.bearing)} · {Math.round(bus.bearing)}°</td>
                      <td>
                        {bus.fixAgeSeconds <= 180 ? (
                          <DotPill tone="good">{formatAge(bus.fixAgeSeconds)}</DotPill>
                        ) : (
                          <Pill tone="warn" mark="▲">{formatAge(bus.fixAgeSeconds)}</Pill>
                        )}
                      </td>
                      <td>{bus.stopEtas?.length ? `${bus.stopEtas.length} stops` : 'Unavailable'}</td>
                    </tr>
                  ))}
                  {filteredVehicles.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                        No vehicles match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel
            title="Selected vehicle"
            subtitle={selectedVehicle ? `Fleet ID ${selectedVehicle.vehicleLabel} · PMPML` : 'Select a vehicle from map or table'}
            foot={
              selectedVehicle && (
                <>
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      navigate('routes', {
                        routeQuery: selectedVehicle.routeNumber,
                        routeCode: selectedVehicle.workingCode
                      })
                    }
                  >
                    Inspect route & stops <AdminIcon name="chevron" size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() =>
                      navigate('notice-draft', {
                        prefillRoute: selectedVehicle.routeNumber,
                        prefillDirection: matchedService ? `Towards ${matchedService.to}` : ''
                      })
                    }
                  >
                    <AdminIcon name="alert" size={14} /> Draft notice
                  </button>
                </>
              )
            }
          >
            {selectedVehicle ? (
              <div className="panel-body">
                <div className="spread">
                  <div className="flex">
                    <RouteBadge number={selectedVehicle.routeNumber} />
                    <strong style={{ fontSize: 13 }}>
                      {matchedService ? `Toward ${matchedService.to}` : `Code ${selectedVehicle.workingCode || '—'}`}
                    </strong>
                  </div>
                  {selectedVehicle.fixAgeSeconds <= 180 ? (
                    <DotPill tone="good">{formatAge(selectedVehicle.fixAgeSeconds)}</DotPill>
                  ) : (
                    <Pill tone="warn" mark="▲">{formatAge(selectedVehicle.fixAgeSeconds)}</Pill>
                  )}
                </div>
                <div className="divider" />
                <KvList
                  pairs={[
                    ['Registration', selectedVehicle.vehicleLabel],
                    ['Working code', selectedVehicle.workingCode || 'Unavailable'],
                    ['Vehicle type (inferred)', selectedVehicle.busType === 'electric' ? 'Electric EV' : selectedVehicle.busType === 'ac' ? 'AC Bus' : 'Normal CNG'],
                    ['GPS fix time', formatIstClock(selectedVehicle.timestamp, true)],
                    ['Feed snapshot age', fleet.feedAgeSeconds != null ? `${fleet.feedAgeSeconds}s` : 'Unavailable'],
                    ['Heading', `${compassLabel(selectedVehicle.bearing)} · ${Math.round(selectedVehicle.bearing)}°`],
                    ['Coordinates', `${selectedVehicle.coords[1].toFixed(4)}, ${selectedVehicle.coords[0].toFixed(4)}`],
                    ['Vehicle speed', selectedVehicle.speedKmh != null ? `${selectedVehicle.speedKmh} km/h` : 'Unavailable in feed']
                  ]}
                />
                <div className="divider" />
                <NoticeBox icon="info">
                  Trip predictions and GPS position age are tracked separately. Speed is omitted when the upstream feed does not report it.
                </NoticeBox>
              </div>
            ) : (
              <div className="panel-body">
                <p className="mini muted">No vehicle selected.</p>
              </div>
            )}
          </Panel>

          <Panel
            title="Upcoming stop predictions"
            subtitle="Matched from vehicle stopEtas and route catalogue"
          >
            <div className="panel-body">
              {upcomingStops.length ? (
                upcomingStops.map(({ stop, epoch }) => (
                  <div key={stop.id + epoch} className="listrow">
                    <span className="boxicon"><AdminIcon name="pin" size={15} /></span>
                    <div className="grow">
                      <strong>{stop.name}</strong>
                      <small>Stop ID {stop.id} · seq #{stop.stopIndex + 1}</small>
                    </div>
                    <Pill tone="good">{formatIstClock(epoch, true)}</Pill>
                  </div>
                ))
              ) : (
                <p className="mini muted">
                  No stop ETA predictions matched for this vehicle in the current snapshot.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function RoutesStopsScreen({ fleet, catalogue, navigate, initialContext }) {
  const [query, setQuery] = useState(initialContext?.routeQuery || '');
  const [modeFilter, setModeFilter] = useState('all');
  const [selectedKey, setSelectedKey] = useState('');

  const matchingServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogue.services.filter((svc) => {
      if (modeFilter === 'bus' && svc.mode !== 'bus') return false;
      if (modeFilter === 'metro' && svc.mode === 'bus') return false;
      if (!q) return true;
      const stopMatch = svc.stops.some((st) => st.name.toLowerCase().includes(q) || st.id.toLowerCase().includes(q));
      return (
        svc.number.toLowerCase().includes(q) ||
        svc.from.toLowerCase().includes(q) ||
        svc.to.toLowerCase().includes(q) ||
        String(svc.routeCode).toLowerCase().includes(q) ||
        stopMatch
      );
    });
  }, [catalogue.services, query, modeFilter]);

  const activeService = useMemo(() => {
    if (selectedKey) {
      const found = matchingServices.find((s) => s.key === selectedKey);
      if (found) return found;
    }
    if (initialContext?.routeCode) {
      const byCode = matchingServices.find((s) => s.routeCode === initialContext.routeCode);
      if (byCode) return byCode;
    }
    return matchingServices[0] || null;
  }, [matchingServices, selectedKey, initialContext]);

  const siblingDirections = useMemo(() => {
    if (!activeService) return [];
    return catalogue.services.filter(
      (s) => s.mode === activeService.mode && s.number === activeService.number
    );
  }, [catalogue.services, activeService]);

  const reportingOnRoute = useMemo(() => {
    if (!activeService) return [];
    return fleet.vehicles.filter(
      (v) => v.routeNumber === activeService.number || (activeService.routeCode && v.workingCode === activeService.routeCode)
    );
  }, [fleet.vehicles, activeService]);

  return (
    <div>
      <PageHead
        title="Routes and stops"
        subtitle="Inspect public route numbers, direction patterns, ordered stops, stop IDs, and published timetables."
        actions={
          <>
            <Pill tone={catalogue.source === 'upstream' ? 'good' : catalogue.source === 'cached' ? 'warn' : 'violet'}>
              Catalogue: {catalogue.source}
            </Pill>
            {activeService && (
              <>
                <button
                  type="button"
                  className="btn"
                  onClick={() => navigate('live', { routeFilter: activeService.number })}
                >
                  <AdminIcon name="map" size={14} /> Show on live fleet
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() =>
                    navigate('notice-draft', {
                      prefillOperator: activeService.operator,
                      prefillLine: activeService.mode !== 'bus' ? activeService.number : '',
                      prefillRoute: activeService.mode === 'bus' ? activeService.number : '',
                      prefillDirection: `Towards ${activeService.to}`,
                      prefillFirstStop: activeService.stops[0]?.name || '',
                      prefillLastStop: activeService.stops.at(-1)?.name || ''
                    })
                  }
                >
                  <AdminIcon name="edit" size={14} /> Draft service notice
                </button>
              </>
            )}
          </>
        }
      />

      {fleet.status !== 'healthy' && !fleet.loading && (
        <div style={{ marginBottom: 12 }}>
          <NoticeBox tone="info" icon="info">
            <strong>Vehicle GPS feed is {fleet.status}.</strong> Route patterns, ordered stops, and timetable details remain fully usable from the {catalogue.source} catalogue.
          </NoticeBox>
        </div>
      )}

      <div className="split sidebar-wide">
        <div className="stack">
          <Panel
            title="Route & direction browser"
            subtitle={`${matchingServices.length} direction records · fetched ${formatIstDateTime(catalogue.fetchedAt)}`}
            action={
              <div className="actions">
                <input
                  type="search"
                  placeholder="Search route # (e.g. 165) or stop..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedKey('');
                  }}
                  style={{
                    height: 30,
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    background: '#f7faf6',
                    fontSize: 11,
                    width: 220
                  }}
                />
                <div className="tabs">
                  {[['all', 'All'], ['bus', 'PMPML'], ['metro', 'Metro']].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      className={`tab ${modeFilter === id ? 'on' : ''}`}
                      onClick={() => setModeFilter(id)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Direction (Origin → Terminus)</th>
                    <th>Stops</th>
                    <th>Hours / Freq</th>
                    <th>Code</th>
                  </tr>
                </thead>
                <tbody>
                  {matchingServices.slice(0, 120).map((svc) => (
                    <tr
                      key={svc.key}
                      className={`clickable ${svc.key === activeService?.key ? 'selected' : ''}`}
                      onClick={() => setSelectedKey(svc.key)}
                    >
                      <td>
                        <RouteBadge number={svc.number} mode={svc.mode} />
                      </td>
                      <td>
                        <strong>{svc.from} → {svc.to}</strong>
                        <small>{svc.operator} · Direction #{svc.directionIndex + 1}</small>
                      </td>
                      <td>{svc.stops.length}</td>
                      <td>
                        {svc.timing ? (
                          <>
                            <strong>{svc.timing.first || '—'}–{svc.timing.last || '—'}</strong>
                            <small>{svc.timing.freq || 'Schedule varies'}</small>
                          </>
                        ) : (
                          <span className="muted">Unavailable</span>
                        )}
                      </td>
                      <td><small>{svc.routeCode}</small></td>
                    </tr>
                  ))}
                  {matchingServices.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                        No matching routes or stops found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>

          {activeService && (
            <Panel
              title={`Ordered stops · ${activeService.number}`}
              subtitle={`${activeService.from} → ${activeService.to} · ${activeService.stops.length} stops`}
              action={
                <button
                  type="button"
                  className="link"
                  onClick={() =>
                    navigate('planner', {
                      fromStop: activeService.stops[0],
                      toStop: activeService.stops.at(-1)
                    })
                  }
                >
                  Test in Commute Planner <AdminIcon name="chevron" size={13} />
                </button>
              }
            >
              <div className="panel-body">
                <div className="timeline-h">
                  {activeService.stops.slice(0, 16).map((stop, idx) => (
                    <div key={stop.id + idx} className="stop">
                      <i className={idx === 0 || idx === activeService.stops.length - 1 ? '' : ''} />
                      <span>{stop.name}</span>
                      <small>#{idx + 1} · {stop.id}</small>
                    </div>
                  ))}
                </div>
                {activeService.stops.length > 16 && (
                  <p className="mini muted" style={{ marginTop: 6 }}>
                    Showing first 16 stops in horizontal strip; all {activeService.stops.length} stops are listed below.
                  </p>
                )}
              </div>
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Seq</th>
                      <th>Stop name</th>
                      <th>Stop ID</th>
                      <th>Coordinates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeService.stops.map((stop, idx) => (
                      <tr key={stop.id + idx}>
                        <td><strong>{idx + 1}</strong></td>
                        <td><strong>{stop.name}</strong></td>
                        <td><code>{stop.id}</code></td>
                        <td>{stop.coords[1].toFixed(5)}, {stop.coords[0].toFixed(5)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </div>

        <div className="stack">
          {activeService && (
            <>
              <Panel
                title="Pattern corridor"
                subtitle={`${activeService.operator} · ${activeService.routeCode}`}
              >
                <div className="panel-body">
                  <Pune3DMap
                    activeRoute={{
                      legs: [{ mode: activeService.mode === 'bus' ? 'bus' : activeService.mode, coords: activeService.stops.map((s) => s.coords) }]
                    }}
                    height="240px"
                    compact
                  />
                </div>
              </Panel>

              <Panel
                title="Direction & timetable metadata"
                subtitle="Independent route code, direction, and schedule provenance"
              >
                <div className="panel-body">
                  {siblingDirections.length > 1 && (
                    <div style={{ marginBottom: 10 }}>
                      <span className="mini muted" style={{ display: 'block', marginBottom: 5 }}>
                        Switch direction for {activeService.number}
                      </span>
                      <div className="tabs">
                        {siblingDirections.map((dir) => (
                          <button
                            key={dir.key}
                            type="button"
                            className={`tab ${dir.key === activeService.key ? 'on' : ''}`}
                            onClick={() => setSelectedKey(dir.key)}
                          >
                            {dir.from} → {dir.to}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <KvList
                    pairs={[
                      ['Operator', activeService.operator],
                      ['Public number / line', activeService.number],
                      ['Working route code', activeService.routeCode],
                      ['Direction index', String(activeService.directionIndex)],
                      ['Operating hours', activeService.timing?.first && activeService.timing?.last ? `${activeService.timing.first}–${activeService.timing.last} IST` : 'Unavailable'],
                      ['Scheduled frequency', activeService.timing?.freq || 'Unavailable'],
                      ['Scheduled trips', activeService.timing?.trips != null ? String(activeService.timing.trips) : 'Unavailable'],
                      ['Fare table', 'Unavailable in catalogue (check operator)'],
                      ['Reporting buses now', fleet.status === 'unavailable' ? 'Feed unavailable' : String(reportingOnRoute.length)]
                    ]}
                  />
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
